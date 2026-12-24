import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentPeriod } from "@/lib/format";
import {
  ZaloReminderClient,
  type RemindInvoiceRow,
} from "@/modules/invoices/components/ZaloReminderClient";

export const metadata: Metadata = {
  title: "Nhắc Zalo",
};

export default async function ZaloReminderPage({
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

  const invoices = await prisma.invoice.findMany({
    where: {
      ownerId: user.id,
      period,
      status: { in: ["unpaid", "partial", "overdue"] },
    },
    include: {
      room: { select: { code: true } },
      property: { select: { name: true } },
      lease: { include: { tenant: { select: { fullName: true, phone: true } } } },
    },
    orderBy: [{ status: "asc" }, { room: { code: "asc" } }],
  });

  const rows: RemindInvoiceRow[] = invoices.map((inv) => ({
    id: inv.id,
    roomCode: inv.room.code,
    propertyName: inv.property.name,
    tenantName: inv.lease.tenant.fullName,
    tenantPhone: inv.lease.tenant.phone,
    period: inv.period,
    totalAmount: Number(inv.totalAmount),
    paidAmount: Number(inv.paidAmount),
    remaining: Math.max(0, Number(inv.totalAmount) - Number(inv.paidAmount)),
    dueDate: inv.dueDate.toISOString(),
    transferCode: inv.transferCode,
    publicSlug: inv.publicSlug,
    status: inv.status,
    zaloRemindedAt: inv.zaloRemindedAt
      ? inv.zaloRemindedAt.toISOString()
      : null,
  }));

  const bankInfo =
    user.bankCode && user.bankAccountNumber
      ? {
          bankCode: user.bankCode,
          accountNumber: user.bankAccountNumber,
          accountName: user.bankAccountName || user.fullName,
        }
      : null;

  return (
    <ZaloReminderClient
      period={period}
      rows={rows}
      bankInfo={bankInfo}
      appUrl={process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}
    />
  );
}
