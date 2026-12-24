import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Building2, CheckCircle2, Phone } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatPeriodLabel, formatVnd } from "@/lib/format";
import { buildVietQrUrl } from "@/lib/vietqr";
import { PrintInvoiceButton } from "@/modules/invoices/components/PrintInvoiceButton";
import { TenantPortalWidgets } from "@/modules/issues/components/TenantPortalWidgets";

export const metadata: Metadata = {
  title: "Hoá đơn tiền phòng",
};

const STATUS_LABEL: Record<string, { text: string; style: string }> = {
  paid: { text: "Đã thanh toán", style: "bg-emerald-100 text-emerald-800" },
  partial: { text: "Đã trả một phần", style: "bg-blue-100 text-blue-800" },
  unpaid: { text: "Chờ thanh toán", style: "bg-amber-100 text-amber-800" },
  overdue: { text: "Quá hạn thanh toán", style: "bg-red-100 text-red-800" },
  cancelled: { text: "Đã huỷ", style: "bg-gray-100 text-gray-600" },
};

export default async function PublicInvoicePortalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const invoice = await prisma.invoice.findUnique({
    where: { publicSlug: slug },
    include: {
      owner: {
        select: {
          fullName: true,
          phone: true,
          bankCode: true,
          bankAccountNumber: true,
          bankAccountName: true,
        },
      },
      property: { select: { name: true, address: true } },
      room: { select: { code: true, floor: true } },
      lease: { include: { tenant: { select: { fullName: true } } } },
      items: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!invoice) {
    notFound();
  }

  const totalAmount = Number(invoice.totalAmount);
  const paidAmount = Number(invoice.paidAmount);
  const remaining = Math.max(0, totalAmount - paidAmount);
  const badge = STATUS_LABEL[invoice.status] ?? STATUS_LABEL.unpaid;

  const qrUrl =
    invoice.owner.bankCode && invoice.owner.bankAccountNumber && remaining > 0
      ? buildVietQrUrl({
          bankCode: invoice.owner.bankCode,
          accountNumber: invoice.owner.bankAccountNumber,
          accountName:
            invoice.owner.bankAccountName || invoice.owner.fullName,
          amount: remaining,
          addInfo: invoice.transferCode,
        })
      : null;

  return (
    <main className="min-h-screen bg-[#f4f6f8] px-4 py-6 sm:py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-xl space-y-4">
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm print:border-0 print:shadow-none">
          {/* Top banner */}
          <div className="border-b border-gray-100 bg-emerald-600 px-6 py-5 text-white print:bg-white print:text-gray-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-100 print:text-gray-500">
                  <Building2 className="h-3.5 w-3.5" />
                  {invoice.property.name}
                </p>
                <h1 className="mt-1 text-xl font-bold">
                  Hoá đơn Phòng {invoice.room.code} ·{" "}
                  {formatPeriodLabel(invoice.period)}
                </h1>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badge.style}`}
              >
                {badge.text}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-emerald-50 print:text-gray-600">
              <span>Khách thuê: {invoice.lease.tenant.fullName}</span>
              <span>
                Hạn thanh toán: {invoice.dueDate.toLocaleDateString("vi-VN")}
              </span>
            </div>
          </div>

          {/* Chi tiết khoản thu */}
          <div className="p-6">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
              Chi tiết khoản thu
            </h2>

            <div className="divide-y divide-gray-100 text-sm">
              {invoice.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div>
                    <p className="font-medium text-gray-900">{item.label}</p>
                    {Number(item.quantity) !== 1 && (
                      <p className="text-xs text-gray-500">
                        {Number(item.quantity)} ×{" "}
                        {formatVnd(Number(item.unitPrice))}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-semibold text-gray-900">
                    {formatVnd(Number(item.amount))}
                  </span>
                </div>
              ))}
            </div>

            {/* Tổng kết */}
            <div className="mt-4 space-y-2 rounded-xl bg-gray-50 p-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Tổng cộng</span>
                <span className="font-semibold text-gray-900">
                  {formatVnd(totalAmount)}
                </span>
              </div>
              {paidAmount > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>Đã thanh toán</span>
                  <span className="font-semibold text-emerald-700">
                    {formatVnd(paidAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold">
                <span className="text-gray-900">Số tiền cần thanh toán</span>
                <span
                  className={
                    remaining > 0 ? "text-emerald-700" : "text-gray-500"
                  }
                >
                  {formatVnd(remaining)}
                </span>
              </div>
            </div>

            {invoice.note && (
              <p className="mt-4 rounded-xl border border-amber-100 bg-amber-50/60 px-4 py-3 text-xs text-amber-900">
                <strong>Ghi chú:</strong> {invoice.note}
              </p>
            )}

            {/* VietQR */}
            {remaining <= 0 ? (
              <div className="mt-6 flex flex-col items-center rounded-2xl bg-emerald-50 p-6 text-center text-emerald-800">
                <CheckCircle2 className="mb-2 h-10 w-10 text-emerald-600" />
                <p className="text-base font-bold">Đã thanh toán đủ</p>
                <p className="mt-1 text-xs">
                  Cảm ơn bạn đã thanh toán hoá đơn kỳ{" "}
                  {formatPeriodLabel(invoice.period)}!
                </p>
              </div>
            ) : qrUrl ? (
              <div className="mt-6 flex flex-col items-center rounded-2xl border border-gray-200 bg-white p-5 text-center">
                <p className="text-sm font-bold text-gray-900">
                  Quét mã VietQR để chuyển khoản nhanh
                </p>
                <p className="mt-0.5 text-xs text-gray-500">
                  Số tiền và nội dung chuyển khoản đã được điền sẵn
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrUrl}
                  alt="Mã VietQR thanh toán hoá đơn"
                  className="mt-3 w-full max-w-[260px] rounded-xl border border-gray-100 bg-white p-1"
                />
                <div className="mt-3 w-full rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-700">
                  <p>
                    Ngân hàng: <strong>{invoice.owner.bankCode}</strong> · STK:{" "}
                    <strong>{invoice.owner.bankAccountNumber}</strong>
                  </p>
                  <p className="mt-0.5">
                    Chủ TK:{" "}
                    <strong>
                      {invoice.owner.bankAccountName || invoice.owner.fullName}
                    </strong>
                  </p>
                  <p className="mt-1 text-emerald-700">
                    Nội dung CK: <strong>{invoice.transferCode}</strong>
                  </p>
                </div>
              </div>
            ) : null}

            {/* Footer chủ nhà & nút in */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-xs text-gray-500">
              <div>
                <p className="font-semibold text-gray-800">
                  Chủ nhà: {invoice.owner.fullName}
                </p>
                {invoice.owner.phone && (
                  <p className="mt-0.5 inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {invoice.owner.phone}
                  </p>
                )}
              </div>
              <PrintInvoiceButton />
            </div>
          </div>
        </div>

        {/* Tiện ích khách thuê: Báo hư hỏng / Sự cố */}
        <TenantPortalWidgets slug={slug} />
      </div>
    </main>
  );
}
