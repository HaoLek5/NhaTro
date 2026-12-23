"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Trash2,
} from "lucide-react";
import {
  createPropertyAction,
  deletePropertyAction,
  updatePropertyAction,
  type PropertyActionState,
} from "@/modules/properties/actions";

export interface PropertyFormData {
  id?: string;
  name: string;
  address: string;
  elecPrice: number;
  waterMode: "fixed" | "per_person" | "per_m3";
  waterPrice: number;
  internetFee: number;
  trashFee: number;
  serviceFee: number;
  motorbikeFee: number;
  dueDay: number;
  note: string;
}

const initialState: PropertyActionState = {};

export function PropertyForm({
  mode,
  initialData,
}: {
  mode: "create" | "edit";
  initialData?: PropertyFormData;
}) {
  const actionFn =
    mode === "edit" && initialData?.id
      ? updatePropertyAction.bind(null, initialData.id)
      : createPropertyAction;

  const [state, formAction, pending] = useActionState(actionFn, initialState);
  const [waterMode, setWaterMode] = useState<"fixed" | "per_person" | "per_m3">(
    initialData?.waterMode ?? "per_person"
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const waterUnit =
    waterMode === "fixed"
      ? "đ/phòng/tháng"
      : waterMode === "per_person"
        ? "đ/người/tháng"
        : "đ/m³";

  function handleDelete() {
    if (!initialData?.id) return;
    if (
      !window.confirm(
        `Bạn có chắc muốn xoá "${initialData.name}"? (Chỉ xoá được khi không có phòng đang thuê.)`
      )
    ) {
      return;
    }
    setDeleteError(null);
    startDelete(async () => {
      const res = await deletePropertyAction(initialData.id!);
      if (res?.error) {
        setDeleteError(res.error);
      }
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href={
              initialData?.id
                ? `/app/nha?property=${initialData.id}`
                : "/app/nha"
            }
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-emerald-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách nhà
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            {mode === "create" ? "Thêm nhà mới" : `Sửa nhà · ${initialData?.name}`}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Thiết lập thông tin chung và đơn giá dịch vụ mặc định cho tất cả các phòng trong nhà.
          </p>
        </div>
      </div>

      {(state.error || deleteError) && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error || deleteError}
        </div>
      )}

      {state.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {state.success}
        </div>
      )}

      <form action={formAction} className="space-y-6">
        {/* Bước 1: Thông tin nhà */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-gray-900">
            1. Thông tin nhà
          </h2>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Tên nhà <span className="text-red-500">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                defaultValue={initialData?.name ?? ""}
                placeholder="Ví dụ: Nhà trọ Sư Vạn Hạnh"
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="address"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Địa chỉ đầy đủ{" "}
                <span className="font-normal text-gray-400">(không bắt buộc)</span>
              </label>
              <input
                id="address"
                name="address"
                type="text"
                defaultValue={initialData?.address ?? ""}
                placeholder="Ví dụ: 123 Sư Vạn Hạnh, Quận 10, TP. Hồ Chí Minh"
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="note"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Ghi chú nội bộ{" "}
                <span className="font-normal text-gray-400">(không hiện cho khách)</span>
              </label>
              <textarea
                id="note"
                name="note"
                rows={2}
                defaultValue={initialData?.note ?? ""}
                placeholder="Mật khẩu wifi, ghi chú vận hành..."
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>
          </div>
        </section>

        {/* Bước 2: Phí dịch vụ chung */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-gray-900">
            2. Phí dịch vụ chung
          </h2>

          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="elecPrice"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Giá điện (đ/kWh)
                </label>
                <input
                  id="elecPrice"
                  name="elecPrice"
                  type="number"
                  min={0}
                  step={100}
                  defaultValue={initialData?.elecPrice ?? 3500}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                />
                <p className="mt-1 text-xs text-gray-500">Gợi ý phổ biến ~3.500đ/số</p>
              </div>

              <div>
                <label
                  htmlFor="dueDay"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Hạn đóng tiền hàng tháng
                </label>
                <select
                  id="dueDay"
                  name="dueDay"
                  defaultValue={initialData?.dueDay ?? 5}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                >
                  <option value={0}>Cuối tháng</option>
                  {Array.from({ length: 28 }, (_, idx) => idx + 1).map((day) => (
                    <option key={day} value={day}>
                      Ngày {day} hằng tháng
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Chế độ tính nước kiểu MONA House */}
            <div>
              <span className="mb-2 block text-sm font-medium text-gray-700">
                Cách tính nước sinh hoạt
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { value: "fixed" as const, label: "Khoán / phòng" },
                  { value: "per_person" as const, label: "Theo người" },
                  { value: "per_m3" as const, label: "Theo khối (m³)" },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                      waterMode === opt.value
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/15"
                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="waterMode"
                      value={opt.value}
                      checked={waterMode === opt.value}
                      onChange={() => setWaterMode(opt.value)}
                      className="sr-only"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>

              <div className="mt-3">
                <label
                  htmlFor="waterPrice"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Đơn giá nước ({waterUnit})
                </label>
                <input
                  id="waterPrice"
                  name="waterPrice"
                  type="number"
                  min={0}
                  step={1000}
                  defaultValue={initialData?.waterPrice ?? 100000}
                  className="w-full max-w-xs rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label
                  htmlFor="internetFee"
                  className="mb-1.5 block text-xs font-medium text-gray-700"
                >
                  Internet (đ/phòng)
                </label>
                <input
                  id="internetFee"
                  name="internetFee"
                  type="number"
                  min={0}
                  step={10000}
                  defaultValue={initialData?.internetFee ?? 100000}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="trashFee"
                  className="mb-1.5 block text-xs font-medium text-gray-700"
                >
                  Rác (đ/phòng)
                </label>
                <input
                  id="trashFee"
                  name="trashFee"
                  type="number"
                  min={0}
                  step={5000}
                  defaultValue={initialData?.trashFee ?? 30000}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="serviceFee"
                  className="mb-1.5 block text-xs font-medium text-gray-700"
                >
                  Phí dịch vụ (đ/phòng)
                </label>
                <input
                  id="serviceFee"
                  name="serviceFee"
                  type="number"
                  min={0}
                  step={10000}
                  defaultValue={initialData?.serviceFee ?? 50000}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="motorbikeFee"
                  className="mb-1.5 block text-xs font-medium text-gray-700"
                >
                  Giữ xe máy (đ/chiếc)
                </label>
                <input
                  id="motorbikeFee"
                  name="motorbikeFee"
                  type="number"
                  min={0}
                  step={10000}
                  defaultValue={initialData?.motorbikeFee ?? 100000}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {mode === "edit" && initialData?.id ? (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Xoá nhà này
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3">
            <Link
              href={
                initialData?.id
                  ? `/app/nha?property=${initialData.id}`
                  : "/app/nha"
              }
              className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Huỷ
            </Link>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Tạo nhà trọ" : "Lưu thay đổi"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
