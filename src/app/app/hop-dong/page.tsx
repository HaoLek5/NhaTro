import type { Metadata } from "next";
import Link from "next/link";
import { FileSignature } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatVnd } from "@/lib/format";
import { createContractAction } from "@/modules/contracts/actions";

export const metadata: Metadata = {
  title: "Hợp đồng",
};

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  draft: { label: "Bản nháp", className: "bg-gray-100 text-gray-700" },
  pending_signature: {
    label: "Chờ khách ký",
    className: "bg-amber-50 text-amber-700",
  },
  signed: { label: "Đã ký", className: "bg-emerald-50 text-emerald-700" },
  cancelled: { label: "Đã huỷ", className: "bg-red-50 text-red-700" },
};

export default async function ContractsListPage({
  searchParams,
}: {
  searchParams: Promise<{ lease?: string }>;
}) {
  const user = await requireUser();
  const { lease: preselectedLeaseId } = await searchParams;

  const [contracts, activeLeases] = await Promise.all([
    prisma.contract.findMany({
      where: { ownerId: user.id },
      include: {
        room: { include: { property: { select: { name: true } } } },
        lease: { include: { tenant: { select: { fullName: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.lease.findMany({
      where: {
        status: "active",
        room: { property: { ownerId: user.id, deletedAt: null } },
      },
      include: {
        tenant: { select: { fullName: true } },
        room: { include: { property: { select: { name: true } } } },
      },
      orderBy: { room: { code: "asc" } },
    }),
  ]);

  const defaultLease =
    activeLeases.find((l) => l.id === preselectedLeaseId) ?? activeLeases[0];

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Hợp đồng thuê & Ký điện tử
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Soạn nhanh hợp đồng kèm danh mục tài sản phòng, ký tay trên màn hình và gửi link ký xác thực CCCD cho khách.
        </p>
      </div>

      {/* Form tạo nhanh hợp đồng */}
      {activeLeases.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-sm font-bold text-gray-900">
            Lập hợp đồng mới từ phòng đang thuê
          </h2>
          <form
            action={async (formData) => {
              "use server";
              await createContractAction(formData);
            }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6"
          >
            <div className="lg:col-span-2">
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Chọn phòng & khách thuê
              </label>
              <select
                name="leaseId"
                required
                defaultValue={defaultLease?.id}
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
              >
                {activeLeases.map((l) => (
                  <option key={l.id} value={l.id}>
                    P.{l.room.code} · {l.tenant.fullName} ({l.room.property.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Ngày bắt đầu
              </label>
              <input
                name="startDate"
                type="date"
                required
                defaultValue={
                  defaultLease
                    ? defaultLease.moveInDate.toISOString().slice(0, 10)
                    : todayIso
                }
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Ngày kết thúc
              </label>
              <input
                name="endDate"
                type="date"
                defaultValue={
                  defaultLease?.contractEndDate
                    ? defaultLease.contractEndDate.toISOString().slice(0, 10)
                    : ""
                }
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Giá thuê (đ)
              </label>
              <input
                name="agreedRent"
                type="number"
                min={0}
                step={100000}
                required
                defaultValue={
                  defaultLease ? Number(defaultLease.monthlyRent) : 3500000
                }
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Tiền cọc (đ)
              </label>
              <input
                name="agreedDeposit"
                type="number"
                min={0}
                step={100000}
                required
                defaultValue={
                  defaultLease ? Number(defaultLease.depositAmount) : 3500000
                }
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-5">
              <input
                name="extraTerms"
                type="text"
                placeholder="Thoả thuận bổ sung (tuỳ chọn, vd: Không nuôi thú cưng, báo trước 30 ngày khi trả phòng...)"
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Tạo hợp đồng
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Danh sách hợp đồng */}
      {contracts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <FileSignature className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-gray-900">
            Chưa có hợp đồng nào được lập
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Chọn một phòng đang thuê ở form phía trên để tạo hợp đồng điện tử ngay.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold text-gray-600">
                <tr>
                  <th className="px-4 py-3">Hợp đồng / Phòng</th>
                  <th className="px-4 py-3">Khách thuê</th>
                  <th className="px-4 py-3">Giá thuê / Cọc</th>
                  <th className="px-4 py-3">Thời hạn</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {contracts.map((c) => {
                  const badge = STATUS_BADGE[c.status] ?? STATUS_BADGE.draft;
                  return (
                    <tr key={c.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-gray-900">
                          P.{c.room.code} · {c.room.property.name}
                        </p>
                        <p className="font-mono text-[11px] text-gray-400">
                          Mã: {c.verificationCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900">
                        {c.lease.tenant.fullName}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-gray-900">
                          {formatVnd(Number(c.agreedRent))}
                        </p>
                        <p className="text-gray-500">
                          Cọc: {formatVnd(Number(c.agreedDeposit))}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        {c.startDate.toLocaleDateString("vi-VN")} →{" "}
                        {c.endDate
                          ? c.endDate.toLocaleDateString("vi-VN")
                          : "Không hạn"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/app/hop-dong/${c.id}`}
                          className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Mở & Ký →
                        </Link>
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
