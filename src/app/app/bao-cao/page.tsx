import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, CalendarClock, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculatePropertyNetProfit } from "@/lib/calculations";
import { formatPeriodLabel, formatVnd, getCurrentPeriod } from "@/lib/format";

export const metadata: Metadata = {
  title: "Báo cáo tổng quan",
};

export default async function ReportsPage({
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

  const now = new Date();
  const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [properties, invoices, expenses, expiringLeases] = await Promise.all([
    prisma.property.findMany({
      where: { ownerId: user.id, deletedAt: null },
      include: {
        rooms: {
          where: { deletedAt: null },
          select: { id: true, status: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invoice.findMany({
      where: {
        ownerId: user.id,
        period,
        status: { not: "cancelled" },
      },
      include: {
        room: true,
        property: true,
        lease: { include: { tenant: true } },
      },
      orderBy: { dueDate: "asc" },
    }),
    prisma.expense.findMany({
      where: {
        ownerId: user.id,
        expenseDate: { gte: startDate, lt: endDate },
      },
    }),
    prisma.lease.findMany({
      where: {
        status: "active",
        contractEndDate: { gte: now, lte: thirtyDaysLater },
        room: { property: { ownerId: user.id, deletedAt: null } },
      },
      include: {
        tenant: true,
        room: { include: { property: true } },
      },
      orderBy: { contractEndDate: "asc" },
    }),
  ]);

  const totalRooms = properties.reduce((s, p) => s + p.rooms.length, 0);
  const occupiedRooms = properties.reduce(
    (s, p) => s + p.rooms.filter((r) => r.status === "occupied").length,
    0
  );
  const occupancyRate =
    totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const billedTotal = invoices.reduce((s, i) => s + Number(i.totalAmount), 0);
  const collectedTotal = invoices.reduce((s, i) => s + Number(i.paidAmount), 0);
  const debtTotal = Math.max(0, billedTotal - collectedTotal);
  const collectionRate =
    billedTotal > 0 ? Math.round((collectedTotal / billedTotal) * 100) : 0;

  const expenseTotal = expenses.reduce((s, e) => s + Number(e.amount), 0);

  const unpaidInvoices = invoices.filter(
    (inv) => Number(inv.totalAmount) - Number(inv.paidAmount) > 0
  );

  // Breakdown theo từng nhà (có trừ tiền thuê chủ gốc cho nhà Sublease)
  const propertyRows = properties.map((prop) => {
    const propInvoices = invoices.filter((i) => i.propertyId === prop.id);
    const propExpenses = expenses.filter((e) => e.propertyId === prop.id);
    const billed = propInvoices.reduce((s, i) => s + Number(i.totalAmount), 0);
    const collected = propInvoices.reduce(
      (s, i) => s + Number(i.paidAmount),
      0
    );
    const debt = Math.max(0, billed - collected);
    const exp = propExpenses.reduce((s, e) => s + Number(e.amount), 0);
    const occ = prop.rooms.filter((r) => r.status === "occupied").length;
    const { subleaseCost, netProfit: net } = calculatePropertyNetProfit({
      collected,
      operatingExpense: exp,
      isSubleased: prop.isSubleased,
      masterLandlordRent: Number(prop.masterLandlordRent),
    });

    return {
      id: prop.id,
      name: prop.name,
      isSubleased: prop.isSubleased,
      occupied: occ,
      totalRooms: prop.rooms.length,
      invoiceCount: propInvoices.length,
      billed,
      collected,
      debt,
      expense: exp,
      subleaseCost,
      net,
    };
  });

  const subleaseTotal = propertyRows.reduce((s, r) => s + r.subleaseCost, 0);
  const netProfit = collectedTotal - expenseTotal - subleaseTotal;

  const generalExpense = expenses
    .filter((e) => !e.propertyId)
    .reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Báo cáo Tổng quan · {formatPeriodLabel(period)}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Hiệu suất lấp đầy, tình hình thu tiền, công nợ và lời/lỗ thực tế.
          </p>
        </div>

        <form method="GET" className="flex items-center gap-2">
          <input
            type="month"
            name="period"
            defaultValue={period}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emerald-600"
          />
          <button
            type="submit"
            className="rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-gray-800"
          >
            Xem kỳ
          </button>
        </form>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Tỷ lệ lấp đầy</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {occupancyRate}%
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            {occupiedRooms} / {totalRooms} phòng đang thuê
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Doanh thu lập</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {formatVnd(billedTotal)}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            {invoices.length} hoá đơn kỳ {formatPeriodLabel(period)}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Đã thu thực tế</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700">
            {formatVnd(collectedTotal)}
          </p>
          <p className="mt-0.5 text-xs text-emerald-700">
            Đạt {collectionRate}% tổng phải thu
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Còn nợ kỳ này</p>
          <p className="mt-1.5 text-2xl font-bold text-red-600">
            {formatVnd(debtTotal)}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            {unpaidInvoices.length} phòng chưa đóng đủ
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">
            Chi vận hành & Thuê gốc
          </p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {formatVnd(expenseTotal + subleaseTotal)}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            Chi vặt: {formatVnd(expenseTotal)}
            {subleaseTotal > 0 ? ` · Thuê gốc: ${formatVnd(subleaseTotal)}` : ""}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
          <p className="flex items-center gap-1 text-xs font-semibold text-emerald-800">
            <TrendingUp className="h-3.5 w-3.5" />
            Lời / Lỗ thực
          </p>
          <p
            className={`mt-1.5 text-2xl font-bold ${
              netProfit >= 0 ? "text-emerald-700" : "text-red-600"
            }`}
          >
            {formatVnd(netProfit)}
          </p>
          <p className="mt-0.5 text-xs text-emerald-800/80">
            Đã thu − Chi vặt{subleaseTotal > 0 ? " − Thuê chủ gốc" : ""}
          </p>
        </div>
      </div>

      {/* Bảng theo nhà */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
        <div className="border-b border-gray-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-gray-900">
            Hiệu quả theo từng nhà
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold text-gray-600">
              <tr>
                <th className="px-4 py-3">Nhà trọ</th>
                <th className="px-4 py-3">Lấp đầy</th>
                <th className="px-4 py-3">Doanh thu lập</th>
                <th className="px-4 py-3">Đã thu</th>
                <th className="px-4 py-3">Còn nợ</th>
                <th className="px-4 py-3">Chi vặt</th>
                <th className="px-4 py-3">Thuê chủ gốc</th>
                <th className="px-4 py-3 text-right">Lời / Lỗ thực</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {propertyRows.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50/70">
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    <span>{row.name}</span>
                    {row.isSubleased && (
                      <span className="ml-2 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                        Thuê lại
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    {row.occupied}/{row.totalRooms} phòng
                  </td>
                  <td className="px-4 py-3">{formatVnd(row.billed)}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-700">
                    {formatVnd(row.collected)}
                  </td>
                  <td className="px-4 py-3 text-red-600">
                    {formatVnd(row.debt)}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {formatVnd(row.expense)}
                  </td>
                  <td className="px-4 py-3 text-amber-700">
                    {row.subleaseCost > 0 ? formatVnd(row.subleaseCost) : "—"}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-bold ${
                      row.net >= 0 ? "text-gray-900" : "text-red-600"
                    }`}
                  >
                    {formatVnd(row.net)}
                  </td>
                </tr>
              ))}
              {generalExpense > 0 && (
                <tr className="bg-gray-50/60">
                  <td className="px-4 py-3 font-medium text-gray-600">
                    Thu chi chung (không gắn nhà)
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">—</td>
                  <td className="px-4 py-3 text-gray-400">0đ</td>
                  <td className="px-4 py-3 text-gray-400">0đ</td>
                  <td className="px-4 py-3 text-gray-400">0đ</td>
                  <td className="px-4 py-3 text-red-600">
                    {formatVnd(generalExpense)}
                  </td>
                  <td className="px-4 py-3 text-gray-400">—</td>
                  <td className="px-4 py-3 text-right font-bold text-red-600">
                    −{formatVnd(generalExpense)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2 cột Hành động nhanh */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Phòng chưa đóng tiền */}
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <AlertCircle className="h-4 w-4 text-red-500" />
              Phòng chưa đóng đủ ({unpaidInvoices.length})
            </h2>
            <Link
              href={`/app/hoa-don?period=${period}`}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>
          {unpaidInvoices.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-500">
              Tuyệt vời! Không còn phòng nào nợ tiền trong kỳ{" "}
              {formatPeriodLabel(period)}.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 text-xs">
              {unpaidInvoices.map((inv) => {
                const rem = Math.max(
                  0,
                  Number(inv.totalAmount) - Number(inv.paidAmount)
                );
                return (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        P.{inv.room.code} · {inv.lease.tenant.fullName}
                      </p>
                      <p className="text-gray-500">
                        {inv.property.name} · Hạn{" "}
                        {inv.dueDate.toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                    <Link
                      href={`/app/hoa-don/${inv.id}`}
                      className="rounded-lg bg-red-50 px-2.5 py-1 font-bold text-red-700 hover:bg-red-100"
                    >
                      {formatVnd(rem)}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Hợp đồng sắp hết hạn trong 30 ngày */}
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <CalendarClock className="h-4 w-4 text-amber-600" />
              Hợp đồng sắp hết hạn trong 30 ngày ({expiringLeases.length})
            </h2>
            <Link
              href="/app/khach-thue"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Danh sách khách →
            </Link>
          </div>
          {expiringLeases.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-500">
              Không có hợp đồng nào sắp hết hạn trong 30 ngày tới.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 text-xs">
              {expiringLeases.map((lease) => (
                <div
                  key={lease.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="font-semibold text-gray-900">
                      P.{lease.room.code} · {lease.tenant.fullName}
                    </p>
                    <p className="text-gray-500">
                      {lease.room.property.name} · Hết hạn:{" "}
                      <strong>
                        {lease.contractEndDate?.toLocaleDateString("vi-VN")}
                      </strong>
                    </p>
                  </div>
                  <Link
                    href={`/app/nha?property=${lease.room.propertyId}&room=${lease.roomId}`}
                    className="rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    Mở phòng →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
