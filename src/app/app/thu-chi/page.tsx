import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentPeriod } from "@/lib/format";
import {
  CashbookClient,
  type CashbookTx,
  type UnpaidInvoiceOption,
} from "@/modules/expenses/components/CashbookClient";

export const metadata: Metadata = {
  title: "Thu chi",
};

const METHOD_LABEL: Record<string, string> = {
  bank_transfer: "Chuyển khoản",
  cash: "Tiền mặt",
  qr: "VietQR",
  other: "Khác",
};

export default async function CashbookPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await requireUser();
  const { period: rawPeriod } = await searchParams;
  const period =
    rawPeriod && /^\d{4}-\d{2}$/.test(rawPeriod)
      ? rawPeriod
      : getCurrentPeriod();

  const [year, month] = period.split("-").map(Number);
  const startDate = new Date(Date.UTC(year, month - 1, 1));
  const endDate = new Date(Date.UTC(year, month, 1));

  const [payments, expenses, unpaidRaw, properties] = await Promise.all([
    prisma.payment.findMany({
      where: {
        ownerId: user.id,
        status: "completed",
        paidAt: { gte: startDate, lt: endDate },
      },
      include: {
        invoice: {
          include: {
            room: true,
            property: true,
            lease: { include: { tenant: true } },
          },
        },
      },
      orderBy: { paidAt: "desc" },
    }),
    prisma.expense.findMany({
      where: {
        ownerId: user.id,
        expenseDate: { gte: startDate, lt: endDate },
      },
      include: { property: true },
      orderBy: { expenseDate: "desc" },
    }),
    prisma.invoice.findMany({
      where: {
        ownerId: user.id,
        period,
        status: { in: ["unpaid", "partial", "overdue"] },
      },
      include: {
        room: true,
        property: true,
        lease: { include: { tenant: true } },
      },
      orderBy: { room: { code: "asc" } },
    }),
    prisma.property.findMany({
      where: { ownerId: user.id, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const totalIncome = payments.reduce((s, p) => s + Number(p.amount), 0);
  const totalExpense = expenses.reduce((s, e) => s + Number(e.amount), 0);

  const unpaidInvoices: UnpaidInvoiceOption[] = unpaidRaw.map((inv) => ({
    id: inv.id,
    roomCode: inv.room.code,
    propertyName: inv.property.name,
    tenantName: inv.lease.tenant.fullName,
    remaining: Math.max(0, Number(inv.totalAmount) - Number(inv.paidAmount)),
    dueDate: inv.dueDate.toISOString(),
    status: inv.status,
  }));

  const totalReceivable = unpaidInvoices.reduce((s, i) => s + i.remaining, 0);

  const transactions: CashbookTx[] = [
    ...payments.map((p) => ({
      id: p.id,
      kind: "income" as const,
      date: p.paidAt.toISOString(),
      title: `Thu tiền P.${p.invoice.room.code} · ${p.invoice.lease.tenant.fullName}`,
      subtitle: p.invoice.property.name,
      amount: Number(p.amount),
      methodLabel: METHOD_LABEL[p.method] ?? p.method,
      invoiceId: p.invoiceId,
    })),
    ...expenses.map((e) => ({
      id: e.id,
      kind: "expense" as const,
      date: e.expenseDate.toISOString(),
      title: e.description,
      subtitle: e.property?.name ?? "Chi chung toàn hệ thống",
      amount: Number(e.amount),
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <CashbookClient
      period={period}
      totalIncome={totalIncome}
      totalExpense={totalExpense}
      totalReceivable={totalReceivable}
      unpaidInvoices={unpaidInvoices}
      transactions={transactions}
      properties={properties}
    />
  );
}
