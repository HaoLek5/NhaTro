import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Receipt, Zap } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPeriodLabel, formatVnd, getCurrentPeriod } from "@/lib/format";

export const metadata: Metadata = {
  title: "Hoá đơn",
};

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  paid: { label: "Đã trả", className: "bg-emerald-50 text-emerald-700" },
  partial: { label: "Trả một phần", className: "bg-blue-50 text-blue-700" },
  unpaid: { label: "Chờ thu", className: "bg-amber-50 text-amber-700" },
  overdue: { label: "Quá hạn", className: "bg-red-50 text-red-700" },
  cancelled: { label: "Đã huỷ", className: "bg-gray-100 text-gray-500" },
};

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; status?: string }>;
}) {
  const user = await requireUser();
  const { period: rawPeriod, status } = await searchParams;
  const period =
    rawPeriod && /^\d{4}-\d{2}$/.test(rawPeriod)
      ? rawPeriod
      : getCurrentPeriod();

  const [invoices, firstProperty] = await Promise.all([
    prisma.invoice.findMany({
      where: {
        ownerId: user.id,
        period,
        ...(status && status !== "all"
          ? { status: status as "unpaid" | "partial" | "overdue" | "paid" }
          : { status: { not: "cancelled" } }),
      },
      include: {
        room: true,
        property: true,
        lease: { include: { tenant: true } },
      },
      orderBy: [{ status: "asc" }, { room: { code: "asc" } }],
    }),
    prisma.property.findFirst({
      where: { ownerId: user.id, deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    }),
  ]);

  const totalAmount = invoices.reduce((s, i) => s + Number(i.totalAmount), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paidAmount), 0);
  const totalRemaining = Math.max(0, totalAmount - totalPaid);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Hoá đơn · {formatPeriodLabel(period)}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Theo dõi hoá đơn tiền phòng & điện nước theo kỳ, gửi link VietQR cho khách.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form method="GET" className="flex items-center gap-2">
            <input
              type="month"
              name="period"
              defaultValue={period}
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Xem kỳ
            </button>
          </form>

          {firstProperty && (
            <Link
              href={`/app/nha/${firstProperty.id}/dien-nuoc?period=${period}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Zap className="h-4 w-4" />
              Chốt điện nước & Lập HĐ
            </Link>
          )}
        </div>
      </div>

      {/* KPI kỳ */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Số hoá đơn</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {invoices.length}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Tổng phải thu</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {formatVnd(totalAmount)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Đã thu</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700">
            {formatVnd(totalPaid)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Còn nợ kỳ này</p>
          <p className="mt-1.5 text-2xl font-bold text-red-600">
            {formatVnd(totalRemaining)}
          </p>
        </div>
      </div>

      {/* Filter status */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { key: "all", label: "Tất cả" },
          { key: "unpaid", label: "Chờ thu" },
          { key: "partial", label: "Trả một phần" },
          { key: "overdue", label: "Quá hạn" },
          { key: "paid", label: "Đã trả" },
        ].map((item) => {
          const active = (status ?? "all") === item.key;
          return (
            <Link
              key={item.key}
              href={`/app/hoa-don?period=${period}&status=${item.key}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-gray-900 text-white"
                  : "bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {invoices.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Receipt className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-gray-900">
            Chưa có hoá đơn nào trong kỳ {formatPeriodLabel(period)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Vào mục Ghi điện / nước của nhà trọ để chốt chỉ số và lập hoá đơn hàng loạt.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold text-gray-600">
                <tr>
                  <th className="px-4 py-3">Phòng / Nhà</th>
                  <th className="px-4 py-3">Khách thuê</th>
                  <th className="px-4 py-3">Tổng tiền</th>
                  <th className="px-4 py-3">Còn thiếu</th>
                  <th className="px-4 py-3">Hạn trả</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoices.map((inv) => {
                  const total = Number(inv.totalAmount);
                  const paid = Number(inv.paidAmount);
                  const rem = Math.max(0, total - paid);
                  const badge = STATUS_BADGE[inv.status] ?? STATUS_BADGE.unpaid;

                  return (
                    <tr key={inv.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-gray-900">
                          P.{inv.room.code}
                        </p>
                        <p className="text-xs text-gray-500">
                          {inv.property.name}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">
                          {inv.lease.tenant.fullName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {inv.transferCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900">
                        {formatVnd(total)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-red-600">
                        {rem > 0 ? formatVnd(rem) : "0đ"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        {inv.dueDate.toLocaleDateString("vi-VN")}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/hd/${inv.publicSlug}`}
                            target="_blank"
                            title="Mở trang khách thuê"
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-emerald-700"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <Link
                            href={`/app/hoa-don/${inv.id}`}
                            className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            Chi tiết →
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
