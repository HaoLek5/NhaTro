import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { deriveInvoiceStatus } from "@/lib/calculations";
import {
  extractSepayApiKey,
  findMatchingInvoice,
  type SepayWebhookPayload,
} from "@/lib/sepay";

export async function POST(request: Request) {
  const apiKey = extractSepayApiKey(request.headers.get("authorization"));
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "Thiếu header Authorization: Apikey <KEY>" },
      { status: 401 }
    );
  }

  const owner = await prisma.user.findUnique({
    where: { sepayApiKey: apiKey },
    select: { id: true },
  });

  if (!owner) {
    return NextResponse.json(
      { ok: false, error: "SePay API Key không hợp lệ" },
      { status: 401 }
    );
  }

  let body: SepayWebhookPayload;
  try {
    body = (await request.json()) as SepayWebhookPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON không hợp lệ" },
      { status: 400 }
    );
  }

  // Bỏ qua giao dịch tiền ra
  if (body.transferType && body.transferType.toLowerCase() !== "in") {
    return NextResponse.json({ ok: true, ignored: "outgoing_transfer" });
  }

  const amount = Number(body.transferAmount ?? 0);
  const content = String(body.content ?? "");

  if (!amount || amount <= 0) {
    return NextResponse.json(
      { ok: false, error: "Số tiền giao dịch không hợp lệ" },
      { status: 400 }
    );
  }

  const externalTxId = body.id
    ? `sepay_${body.id}`
    : body.referenceCode
      ? `sepay_ref_${body.referenceCode}`
      : null;

  // Chống trùng giao dịch (Idempotency)
  if (externalTxId) {
    const existing = await prisma.payment.findUnique({
      where: { externalTxId },
      select: { id: true, invoiceId: true },
    });
    if (existing) {
      return NextResponse.json({
        ok: true,
        duplicate: true,
        paymentId: existing.id,
        invoiceId: existing.invoiceId,
      });
    }
  }

  const unpaidInvoices = await prisma.invoice.findMany({
    where: {
      ownerId: owner.id,
      status: { in: ["unpaid", "partial", "overdue"] },
    },
    orderBy: { dueDate: "asc" },
  });

  const matched = findMatchingInvoice(content, unpaidInvoices);
  if (!matched) {
    return NextResponse.json({
      ok: true,
      matched: false,
      message: "Không tìm thấy hoá đơn chưa thanh toán khớp nội dung chuyển khoản",
    });
  }

  const paidAt = body.transactionDate
    ? new Date(body.transactionDate)
    : new Date();
  const validPaidAt = Number.isNaN(paidAt.getTime()) ? new Date() : paidAt;

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        ownerId: owner.id,
        invoiceId: matched.id,
        amount,
        paidAt: validPaidAt,
        method: "qr",
        source: "sepay_webhook",
        externalTxId,
        note: `SePay tự động khớp (${body.gateway || "Bank"}): ${content}`.slice(
          0,
          490
        ),
        status: "completed",
      },
    });

    const agg = await tx.payment.aggregate({
      where: { invoiceId: matched.id, status: "completed" },
      _sum: { amount: true },
    });

    const newPaidAmount = Number(agg._sum.amount ?? 0);
    const nextStatus = deriveInvoiceStatus({
      totalAmount: Number(matched.totalAmount),
      paidAmount: newPaidAmount,
      dueDate: matched.dueDate,
      currentStatus: matched.status,
    });

    await tx.invoice.update({
      where: { id: matched.id },
      data: {
        paidAmount: newPaidAmount,
        status: nextStatus,
      },
    });

    return { paymentId: payment.id, nextStatus, newPaidAmount };
  });

  revalidatePath(`/app/hoa-don/${matched.id}`);
  revalidatePath("/app/hoa-don");
  revalidatePath("/app/thu-chi");
  revalidatePath("/app/bao-cao");
  revalidatePath("/app/nha");
  revalidatePath(`/hd/${matched.publicSlug}`);

  return NextResponse.json({
    ok: true,
    matched: true,
    invoiceId: matched.id,
    transferCode: matched.transferCode,
    ...result,
  });
}
