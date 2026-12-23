import type { Metadata } from "next";
import Link from "next/link";
import { Phone, Search, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatVnd } from "@/lib/format";

export const metadata: Metadata = {
  title: "Khách thuê",
};

export default async function TenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const user = await requireUser();
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const leases = await prisma.lease.findMany({
    where: {
      room: { property: { ownerId: user.id, deletedAt: null } },
      ...(query
        ? {
            OR: [
              { tenant: { fullName: { contains: query, mode: "insensitive" } } },
              { tenant: { phone: { contains: query, mode: "insensitive" } } },
              {
                tenant: {
                  cccdNumber: { contains: query, mode: "insensitive" },
                },
              },
              { room: { code: { contains: query, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      tenant: true,
      room: { include: { property: true } },
    },
    orderBy: [{ status: "asc" }, { moveInDate: "desc" }],
  });

  const activeCount = leases.filter((l) => l.status === "active").length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Khách thuê</h1>
          <p className="mt-1 text-sm text-gray-500">
            Đang ở: <strong className="text-gray-800">{activeCount}</strong> · Tổng lịch sử:{" "}
            <strong className="text-gray-800">{leases.length}</strong>
          </p>
        </div>

        <form method="GET" className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            name="q"
            defaultValue={query}
            placeholder="Tìm tên khách, SĐT, CCCD, mã phòng..."
            className="w-full rounded-xl border border-gray-300 bg-white py-2 pl-10 pr-4 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
          />
        </form>
      </div>

      {leases.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Users className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-gray-900">
            {query
              ? `Không tìm thấy khách nào khớp "${query}"`
              : "Chưa có khách thuê nào"}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Vào mục Quản lý nhà, bấm chọn phòng trống để thêm khách vào ở.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold text-gray-600">
                <tr>
                  <th className="px-4 py-3">Khách thuê</th>
                  <th className="px-4 py-3">Phòng / Nhà</th>
                  <th className="px-4 py-3">Giá thuê</th>
                  <th className="px-4 py-3">Vào ở / Hạn HĐ</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {leases.map((lease) => (
                  <tr key={lease.id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">
                        {lease.tenant.fullName}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                        {lease.tenant.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {lease.tenant.phone}
                          </span>
                        )}
                        {lease.tenant.cccdNumber && (
                          <span>CCCD: {lease.tenant.cccdNumber}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-gray-900">
                        Phòng {lease.room.code}
                      </span>
                      <p className="text-xs text-gray-500">
                        {lease.room.property.name}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {formatVnd(Number(lease.monthlyRent))}
                      <p className="text-xs text-gray-500">
                        {lease.occupantsCount} người · {lease.motorbikeCount} xe
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      <p>
                        Vào: {lease.moveInDate.toLocaleDateString("vi-VN")}
                      </p>
                      <p className="text-gray-500">
                        Hạn:{" "}
                        {lease.contractEndDate
                          ? lease.contractEndDate.toLocaleDateString("vi-VN")
                          : "Không hạn"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {lease.status === "active" ? (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          Đang ở
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                          Đã rời{" "}
                          {lease.moveOutDate
                            ? `(${lease.moveOutDate.toLocaleDateString("vi-VN")})`
                            : ""}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/app/nha?property=${lease.room.propertyId}&room=${lease.roomId}`}
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Mở phòng →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
