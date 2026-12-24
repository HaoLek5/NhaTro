"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deriveInvoiceStatus } from "@/lib/calculations";
import { recordPaymentSchema } from "./schema";

export interface PaymentActionResult {
  error?: string;
  success?: string;
}

export async function recordPaymentAction(
  formData: FormData
): Promise<PaymentActionResult> {
  const user = await requireUser();
  const parsed = recordPaymentSchema.safeParse({
    invoiceId: formData.get("invoiceId"),
    amount: formData.get("amount"),
    paidAt: formData.get("paidAt") ?? "",
    method: formData.get("method") ?? "bank_transfer",
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { invoiceId, amount, paidAt, method, note } = parsed.data;

  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, ownerId: user.id, status: { not: "cancelled" } },
  });

  if (!invoice) {
    return { error: "Không tìm thấy hoá đơn hợp lệ." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.create({
      data: {
        ownerId: user.id,
        invoiceId: invoice.id,
        amount,
        paidAt: paidAt ? new Date(paidAt) : new Date(),
        method,
        note: note || null,
        status: "completed",
      },
    });

    const agg = await tx.payment.aggregate({
      where: { invoiceId: invoice.id, status: "completed" },
      _sum: { amount: true },
    });

    const newPaidAmount = Number(agg._sum.amount ?? 0);
    const nextStatus = deriveInvoiceStatus({
      totalAmount: Number(invoice.totalAmount),
      paidAmount: newPaidAmount,
      dueDate: invoice.dueDate,
      currentStatus: invoice.status,
    });

    await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        paidAmount: newPaidAmount,
        status: nextStatus,
      },
    });
  });

  revalidatePath(`/app/hoa-don/${invoice.id}`);
  revalidatePath("/app/hoa-don");
  revalidatePath("/app/thu-chi");
  revalidatePath("/app/bao-cao");
  revalidatePath("/app/nha");
  revalidatePath(`/hd/${invoice.publicSlug}`);

  return { success: "Đã ghi nhận phiếu thu thành công." };
}

export async function cancelPaymentAction(
  paymentId: string
): Promise<PaymentActionResult> {
  const user = await requireUser();

  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, ownerId: user.id, status: "completed" },
    include: { invoice: true },
  });

  if (!payment) {
    return { error: "Không tìm thấy phiếu thu hoặc phiếu đã bị huỷ." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "cancelled" },
    });

    const agg = await tx.payment.aggregate({
      where: { invoiceId: payment.invoiceId, status: "completed" },
      _sum: { amount: true },
    });

    const newPaidAmount = Number(agg._sum.amount ?? 0);
    const nextStatus = deriveInvoiceStatus({
      totalAmount: Number(payment.invoice.totalAmount),
      paidAmount: newPaidAmount,
      dueDate: payment.invoice.dueDate,
      currentStatus: payment.invoice.status,
    });

    await tx.invoice.update({
      where: { id: payment.invoiceId },
      data: {
        paidAmount: newPaidAmount,
        status: nextStatus,
      },
    });
  });

  revalidatePath(`/app/hoa-don/${payment.invoiceId}`);
  revalidatePath("/app/hoa-don");
  revalidatePath("/app/thu-chi");
  revalidatePath("/app/bao-cao");
  revalidatePath("/app/nha");
  revalidatePath(`/hd/${payment.invoice.publicSlug}`);

  return { success: "Đã huỷ phiếu thu và hoàn lại công nợ hoá đơn." };
}
