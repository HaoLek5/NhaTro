"use client";

import { useState, useTransition } from "react";
import { Layers, Loader2, Plus, X } from "lucide-react";
import {
  bulkCreateRoomsAction,
  createRoomAction,
} from "@/modules/rooms/actions";

interface AddRoomsModalProps {
  propertyId: string;
  propertyName: string;
  onClose: () => void;
}

export function AddRoomsModal({
  propertyId,
  propertyName,
  onClose,
}: AddRoomsModalProps) {
  const [tab, setTab] = useState<"bulk" | "single">("bulk");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Preview state for bulk tab
  const [startFloor, setStartFloor] = useState(1);
  const [floorCount, setFloorCount] = useState(2);
  const [roomsPerFloor, setRoomsPerFloor] = useState(4);
  const [prefix, setPrefix] = useState("");

  const previewCodes: string[] = [];
  for (let f = startFloor; f < startFloor + Math.min(floorCount, 3); f++) {
    for (let i = 1; i <= Math.min(roomsPerFloor, 4); i++) {
      previewCodes.push(`${prefix}${f}${String(i).padStart(2, "0")}`);
    }
  }
  const totalBulkCount = Math.max(0, floorCount * roomsPerFloor);

  function handleBulkSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await bulkCreateRoomsAction(formData);
      if (res.error) {
        setError(res.error);
      } else {
        onClose();
      }
    });
  }

  function handleSingleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createRoomAction(formData);
      if (res.error) {
        setError(res.error);
      } else {
        onClose();
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Thêm phòng</h2>
            <p className="text-xs text-gray-500">{propertyName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => {
              setTab("bulk");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              tab === "bulk"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Tạo nhiều phòng
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("single");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              tab === "single"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Tự gõ 1 phòng
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {tab === "bulk" ? (
          <form onSubmit={handleBulkSubmit} className="space-y-4">
            <input type="hidden" name="propertyId" value={propertyId} />
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Từ tầng
                </label>
                <input
                  name="startFloor"
                  type="number"
                  min={1}
                  max={50}
                  value={startFloor}
                  onChange={(e) => setStartFloor(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Số tầng
                </label>
                <input
                  name="floorCount"
                  type="number"
                  min={1}
                  max={30}
                  value={floorCount}
                  onChange={(e) => setFloorCount(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Phòng / tầng
                </label>
                <input
                  name="roomsPerFloor"
                  type="number"
                  min={1}
                  max={50}
                  value={roomsPerFloor}
                  onChange={(e) =>
                    setRoomsPerFloor(Number(e.target.value) || 1)
                  }
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Tiền tố mã (tuỳ chọn)
                </label>
                <input
                  name="prefix"
                  type="text"
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  placeholder="Vd: P hoặc A-"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Giá phòng mặc định (đ/tháng)
                </label>
                <input
                  name="baseRent"
                  type="number"
                  min={0}
                  step={100000}
                  defaultValue={3500000}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
              <p className="font-semibold">
                Sẽ tạo tối đa {totalBulkCount} phòng:
              </p>
              <p className="mt-1 text-emerald-800">
                {previewCodes.join(", ")}
                {totalBulkCount > previewCodes.length ? ", ..." : ""}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Tạo {totalBulkCount} phòng
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSingleSubmit} className="space-y-4">
            <input type="hidden" name="propertyId" value={propertyId} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Mã phòng <span className="text-red-500">*</span>
                </label>
                <input
                  name="code"
                  type="text"
                  required
                  placeholder="Vd: 301"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Tầng
                </label>
                <input
                  name="floor"
                  type="number"
                  min={0}
                  defaultValue={1}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Tiền phòng / tháng (đ)
              </label>
              <input
                name="baseRent"
                type="number"
                min={0}
                step={100000}
                defaultValue={3500000}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Ghi chú (tuỳ chọn)
              </label>
              <input
                name="note"
                type="text"
                placeholder="Có ban công, máy lạnh mới..."
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Thêm phòng
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
