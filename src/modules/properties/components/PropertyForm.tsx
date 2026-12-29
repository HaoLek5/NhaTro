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
  billingMode?: "advance_rent" | "same_period";
  isSubleased?: boolean;
  masterLandlordRent?: number;
  masterLandlordName?: string;
  masterLandlordPhone?: string;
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
  const [billingMode, setBillingMode] = useState<
    "advance_rent" | "same_period"
  >(initialData?.billingMode ?? "advance_rent");
  const [isSubleased, setIsSubleased] = useState(
    initialData?.isSubleased ?? false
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

            {/* Kiểu tính kỳ hoá đơn */}
            <div>
              <span className="mb-2 block text-sm font-medium text-gray-700">
                Kiểu tính kỳ hoá đơn
              </span>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer flex-col rounded-xl border p-3 transition ${
                    billingMode === "advance_rent"
                      ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/15"
                      : "border-gray-200 bg-white hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="billingMode"
                    value="advance_rent"
                    checked={billingMode === "advance_rent"}
                    onChange={() => setBillingMode("advance_rent")}
                    className="sr-only"
                  />
                  <span className="text-sm font-semibold text-gray-900">
                    Thu đầu tháng (Phổ biến)
                  </span>
                  <span className="mt-0.5 text-xs text-gray-500">
                    Tiền phòng tháng tới + Điện/nước & dịch vụ tháng vừa qua
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer flex-col rounded-xl border p-3 transition ${
                    billingMode === "same_period"
                      ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/15"
                      : "border-gray-200 bg-white hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="billingMode"
                    value="same_period"
                    checked={billingMode === "same_period"}
                    onChange={() => setBillingMode("same_period")}
                    className="sr-only"
                  />
                  <span className="text-sm font-semibold text-gray-900">
                    Thu cuối tháng (Cùng kỳ)
                  </span>
                  <span className="mt-0.5 text-xs text-gray-500">
                    Tiền phòng + Điện/nước & dịch vụ tính gộp trong cùng 1 tháng
                  </span>
                </label>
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

        {/* Bước 3: Tiền thuê nhà (Thuê lại / Sublease) kiểu MONA House */}
        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
          <h2 className="mb-3 text-base font-bold text-gray-900">
            3. Tiền thuê nhà (Thuê lại / Sublease)
          </h2>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-gray-800">
            <input
              type="checkbox"
              name="isSubleased"
              checked={isSubleased}
              onChange={(e) => setIsSubleased(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600"
            />
            Nhà này tôi thuê lại của chủ khác để cho thuê lại
          </label>
          <p className="mt-1 text-xs text-gray-500">
            Khi bật, tiền thuê trả chủ gốc mỗi tháng sẽ tự động trừ vào Lời / Lỗ thực tế trên Báo cáo tổng quan.
          </p>

          {isSubleased && (
            <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-amber-200 bg-amber-50/50 p-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="masterLandlordRent"
                  className="mb-1.5 block text-xs font-semibold text-amber-950"
                >
                  Tiền trả chủ gốc / tháng (đ){" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  id="masterLandlordRent"
                  name="masterLandlordRent"
                  type="number"
                  min={0}
                  step={500000}
                  required={isSubleased}
                  defaultValue={initialData?.masterLandlordRent ?? 0}
                  placeholder="Ví dụ: 12000000"
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="masterLandlordName"
                  className="mb-1.5 block text-xs font-medium text-gray-700"
                >
                  Tên chủ nhà gốc (tuỳ chọn)
                </label>
                <input
                  id="masterLandlordName"
                  name="masterLandlordName"
                  type="text"
                  defaultValue={initialData?.masterLandlordName ?? ""}
                  placeholder="Chú Hùng"
                  className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="masterLandlordPhone"
                  className="mb-1.5 block text-xs font-medium text-gray-700"
                >
                  SĐT chủ gốc (tuỳ chọn)
                </label>
                <input
                  id="masterLandlordPhone"
                  name="masterLandlordPhone"
                  type="tel"
                  defaultValue={initialData?.masterLandlordPhone ?? ""}
                  placeholder="0909123456"
                  className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>
          )}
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
