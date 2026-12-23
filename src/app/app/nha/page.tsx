import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CreditCard, Plus } from "lucide-react";
import { getGreetingName, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPeriodLabel, getCurrentPeriod } from "@/lib/format";

export const metadata: Metadata = {
  title: "Quản lý nhà",
};

export default async function PropertiesOverviewPage() {
  const user = await requireUser();
  const greetingName = getGreetingName(user);
  const periodLabel = formatPeriodLabel(getCurrentPeriod());

  const [propertyCount, roomStats] = await Promise.all([
    prisma.property.count({
      where: { ownerId: user.id, deletedAt: null },
    }),
    prisma.room.groupBy({
      by: ["status"],
      where: {
        deletedAt: null,
        property: { ownerId: user.id, deletedAt: null },
      },
      _count: true,
    }),
  ]);

  const totalRooms = roomStats.reduce((sum, item) => sum + item._count, 0);
  const occupiedRooms =
    roomStats.find((s) => s.status === "occupied")?._count ?? 0;
  const vacantRooms = roomStats.find((s) => s.status === "vacant")?._count ?? 0;
  const occupancyRate =
    totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const missingBank = !user.bankCode || !user.bankAccountNumber;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header chào hỏi & kỳ giống MONA House */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Chào {greetingName}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Tổng quan nhà trọ · Đang xem kỳ{" "}
            <span className="font-semibold text-gray-800">{periodLabel}</span>
          </p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-600/10 px-4 py-2 text-sm font-semibold text-emerald-700">
          <Plus className="h-4 w-4" />
          Thêm nhà & phòng (Chặng 2)
        </span>
      </div>

      {/* Nhắc cài đặt VietQR nếu chưa có */}
      {missingBank && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Chưa cài đặt tài khoản ngân hàng nhận VietQR
              </p>
              <p className="text-xs text-amber-800">
                Thêm STK để mọi hoá đơn gửi khách tự động đính kèm mã QR chuyển khoản.
              </p>
            </div>
          </div>
          <Link
            href="/app/cai-dat"
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Cài đặt ngay
          </Link>
        </div>
      )}

      {/* Dải KPI nhanh kiểu MONA House */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Số nhà quản lý</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {propertyCount}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Đang thuê / Tổng</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {occupiedRooms} / {totalRooms}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Tỷ lệ lấp đầy</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700">
            {occupancyRate}%
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Phòng trống</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">
            {vacantRooms}
          </p>
        </div>
      </div>

      {/* Legend trạng thái phòng chuẩn MONA House */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-600">
        <span className="font-semibold text-gray-700">Trạng thái phòng:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          Đã trả
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          Chờ thu
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
          Quá hạn
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
          Chưa lập HĐ
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
          Trống
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
          Bảo trì
        </span>
      </div>

      {/* Empty / Foundation Status Card */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <Building2 className="h-6 w-6" />
        </div>
        <h2 className="text-base font-semibold text-gray-900">
          Khung ứng dụng Chặng 1 đã sẵn sàng
        </h2>
        <p className="mt-1 max-w-md text-sm text-gray-500">
          Các màn hình quản lý nhà, tạo hàng loạt phòng theo tầng và nhận khách thuê sẽ được hoàn thiện ở <strong>Chặng 2</strong>.
        </p>
      </div>
    </div>
  );
}
