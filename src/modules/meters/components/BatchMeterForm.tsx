"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  Loader2,
  Receipt,
  Save,
  Zap,
} from "lucide-react";
import { formatPeriodLabel, formatVnd } from "@/lib/format";
import { saveBatchMetersAction } from "@/modules/meters/actions";

export interface MeterRoomRow {
  roomId: string;
  code: string;
  floor: number;
  tenantName: string | null;
  hasInvoice: boolean;
  invoiceId: string | null;
  elecOld: number;
  elecNew: number;
  waterOld: number;
  waterNew: number;
}

interface BatchMeterFormProps {
  propertyId: string;
  propertyName: string;
  period: string;
  elecPrice: number;
  waterMode: "fixed" | "per_person" | "per_m3";
  waterPrice: number;
  initialRows: MeterRoomRow[];
}

export function BatchMeterForm({
  propertyId,
  propertyName,
  period,
  elecPrice,
  waterMode,
  waterPrice,
  initialRows,
}: BatchMeterFormProps) {
  const router = useRouter();
  const [rows, setRows] = useState<MeterRoomRow[]>(initialRows);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  const showWaterMeter = waterMode === "per_m3";

  function updateRow(
    roomId: string,
    field: "elecOld" | "elecNew" | "waterOld" | "waterNew",
    value: number
  ) {
    setRows((prev) =>
      prev.map((row) => (row.roomId === roomId ? { ...row, [field]: value } : row))
    );
  }

  function handleSave(autoGenerateInvoices: boolean) {
    setFeedback({});
    startTransition(async () => {
      const res = await saveBatchMetersAction({
        propertyId,
        period,
        rows: rows.map((r) => ({
          roomId: r.roomId,
          elecOld: r.elecOld,
          elecNew: r.elecNew,
          waterOld: r.waterOld,
          waterNew: r.waterNew,
        })),
        autoGenerateInvoices,
      });

      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  // Group by floor
  const floorMap = new Map<number, MeterRoomRow[]>();
  for (const r of rows) {
    const list = floorMap.get(r.floor) ?? [];
    list.push(r);
    floorMap.set(r.floor, list);
  }
  const floors = Array.from(floorMap.entries()).sort(([a], [b]) => a - b);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href={`/app/nha?property=${propertyId}`}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-emerald-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại {propertyName}
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            Ghi điện / nước · {formatPeriodLabel(period)}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Điện: <strong>{formatVnd(elecPrice)}/kWh</strong> · Nước:{" "}
            <strong>
              {waterMode === "per_m3"
                ? `${formatVnd(waterPrice)}/m³ (theo đồng hồ)`
                : waterMode === "per_person"
                  ? `${formatVnd(waterPrice)}/người/tháng`
                  : `${formatVnd(waterPrice)}/phòng/tháng`}
            </strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-600">Chọn kỳ:</label>
          <input
            type="month"
            value={period}
            onChange={(e) => {
              if (e.target.value) {
                router.push(
                  `/app/nha/${propertyId}/dien-nuoc?period=${e.target.value}`
                );
              }
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {feedback.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {feedback.error}
        </div>
      )}
      {feedback.success && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback.success}
          </span>
          <Link
            href={`/app/hoa-don?period=${period}`}
            className="text-xs font-bold text-emerald-700 underline"
          >
            Xem danh sách hoá đơn →
          </Link>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center text-sm text-gray-500">
          Nhà này chưa có phòng nào để ghi chỉ số.
        </div>
      ) : (
        <div className="space-y-5">
          {floors.map(([floor, floorRows]) => (
            <section
              key={floor}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs"
            >
              <div className="border-b border-gray-100 bg-gray-50 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-gray-600">
                Tầng {floor}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-100 text-xs font-semibold text-gray-500">
                    <tr>
                      <th className="px-4 py-3">Phòng / Khách</th>
                      <th className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-amber-600">
                          <Zap className="h-3.5 w-3.5" /> Điện cũ
                        </span>
                      </th>
                      <th className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-amber-600">
                          <Zap className="h-3.5 w-3.5" /> Điện mới
                        </span>
                      </th>
                      <th className="px-4 py-3">Tiêu thụ điện</th>
                      {showWaterMeter && (
                        <>
                          <th className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 text-blue-600">
                              <Droplets className="h-3.5 w-3.5" /> Nước cũ
                            </span>
                          </th>
                          <th className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 text-blue-600">
                              <Droplets className="h-3.5 w-3.5" /> Nước mới
                            </span>
                          </th>
                          <th className="px-4 py-3">Tiêu thụ nước</th>
                        </>
                      )}
                      <th className="px-4 py-3 text-right">Hoá đơn kỳ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {floorRows.map((row) => {
                      const elecUsage = Math.max(
                        0,
                        Number((row.elecNew - row.elecOld).toFixed(2))
                      );
                      const elecCost = Math.round(elecUsage * elecPrice);
                      const elecInvalid = row.elecNew < row.elecOld;

                      const waterUsage = Math.max(
                        0,
                        Number((row.waterNew - row.waterOld).toFixed(2))
                      );
                      const waterCost = Math.round(waterUsage * waterPrice);
                      const waterInvalid = row.waterNew < row.waterOld;

                      return (
                        <tr key={row.roomId} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3">
                            <p className="font-bold text-gray-900">
                              P.{row.code}
                            </p>
                            <p className="text-xs text-gray-500">
                              {row.tenantName ?? "Phòng trống"}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={row.elecOld}
                              onChange={(e) =>
                                updateRow(
                                  row.roomId,
                                  "elecOld",
                                  Number(e.target.value) || 0
                                )
                              }
                              className="w-24 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm outline-none focus:border-emerald-600"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={row.elecNew}
                              onChange={(e) =>
                                updateRow(
                                  row.roomId,
                                  "elecNew",
                                  Number(e.target.value) || 0
                                )
                              }
                              className={`w-24 rounded-lg border px-2.5 py-1.5 text-sm outline-none ${
                                elecInvalid
                                  ? "border-red-400 bg-red-50"
                                  : "border-gray-300 focus:border-emerald-600"
                              }`}
                            />
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {elecInvalid ? (
                              <span className="font-semibold text-red-600">
                                Số mới &lt; số cũ
                              </span>
                            ) : (
                              <>
                                <p className="font-semibold text-gray-900">
                                  {elecUsage} kWh
                                </p>
                                <p className="text-gray-500">
                                  {formatVnd(elecCost)}
                                </p>
                              </>
                            )}
                          </td>

                          {showWaterMeter && (
                            <>
                              <td className="px-4 py-3">
                                <input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={row.waterOld}
                                  onChange={(e) =>
                                    updateRow(
                                      row.roomId,
                                      "waterOld",
                                      Number(e.target.value) || 0
                                    )
                                  }
                                  className="w-24 rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm outline-none focus:border-emerald-600"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <input
                                  type="number"
                                  min={0}
                                  step="any"
                                  value={row.waterNew}
                                  onChange={(e) =>
                                    updateRow(
                                      row.roomId,
                                      "waterNew",
                                      Number(e.target.value) || 0
                                    )
                                  }
                                  className={`w-24 rounded-lg border px-2.5 py-1.5 text-sm outline-none ${
                                    waterInvalid
                                      ? "border-red-400 bg-red-50"
                                      : "border-gray-300 focus:border-emerald-600"
                                  }`}
                                />
                              </td>
                              <td className="px-4 py-3 text-xs">
                                {waterInvalid ? (
                                  <span className="font-semibold text-red-600">
                                    Số mới &lt; số cũ
                                  </span>
                                ) : (
                                  <>
                                    <p className="font-semibold text-gray-900">
                                      {waterUsage} m³
                                    </p>
                                    <p className="text-gray-500">
                                      {formatVnd(waterCost)}
                                    </p>
                                  </>
                                )}
                              </td>
                            </>
                          )}

                          <td className="px-4 py-3 text-right">
                            {row.hasInvoice && row.invoiceId ? (
                              <Link
                                href={`/app/hoa-don/${row.invoiceId}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                              >
                                Đã lập HĐ →
                              </Link>
                            ) : row.tenantName ? (
                              <span className="text-xs text-gray-400">
                                Chưa lập HĐ
                              </span>
                            ) : (
                              <span className="text-xs text-gray-300">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          {/* Sticky bottom action bar */}
          <div className="flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave(false)}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Chỉ lưu chỉ số
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Receipt className="h-4 w-4" />
              )}
              Lưu & Lập hoá đơn kỳ {formatPeriodLabel(period)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
