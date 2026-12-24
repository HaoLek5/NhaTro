import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { InvoiceDetailClient } from "@/modules/invoices/components/InvoiceDetailClient";

export const metadata: Metadata = {
  title: "Chi tiết hoá đơn",
};

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const invoice = await prisma.invoice.findFirst({
    where: { id, ownerId: user.id },
    include: {
      room: true,
      property: true,
      lease: { include: { tenant: true } },
      items: { orderBy: { sortOrder: "asc" } },
      payments: { orderBy: { paidAt: "desc" } },
    },
  });

  if (!invoice) {
    notFound();
  }

  const bankInfo =
    user.bankCode && user.bankAccountNumber
      ? {
          bankCode: user.bankCode,
          accountNumber: user.bankAccountNumber,
          accountName: user.bankAccountName || user.fullName,
        }
      : null;

  return (
    <InvoiceDetailClient
      invoice={{
        id: invoice.id,
        period: invoice.period,
        transferCode: invoice.transferCode,
        publicSlug: invoice.publicSlug,
        dueDate: invoice.dueDate.toISOString(),
        totalAmount: Number(invoice.totalAmount),
        paidAmount: Number(invoice.paidAmount),
        status: invoice.status,
        note: invoice.note,
        roomCode: invoice.room.code,
        propertyId: invoice.propertyId,
        propertyName: invoice.property.name,
        tenantName: invoice.lease.tenant.fullName,
        tenantPhone: invoice.lease.tenant.phone,
        items: invoice.items.map((item) => ({
          id: item.id,
          itemType: item.itemType,
          label: item.label,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          amount: Number(item.amount),
        })),
        payments: invoice.payments.map((p) => ({
          id: p.id,
          amount: Number(p.amount),
          paidAt: p.paidAt.toISOString(),
          method: p.method,
          note: p.note,
          status: p.status,
        })),
        bankInfo,
        appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      }}
    />
  );
}
