"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Calendar, CheckCircle2, Phone, XCircle } from "lucide-react";
import { updateAppointmentStatusAction } from "@/modules/listings/actions";

export interface SerializedAppointment {
  id: string;
  roomCode: string;
  propertyName: string;
  visitorName: string;
  visitorPhone: string;
  scheduledAt: string;
  note: string | null;
  status: "pending" | "confirmed" | "completed" | "cancelled";
}

const STATUS_META = {
  pending: { label: "Chờ xác nhận", className: "bg-amber-50 text-amber-700" },
  confirmed: { label: "Đã xác nhận", className: "bg-blue-50 text-blue-700" },
  completed: {
    label: "Đã ghé xem",
    className: "bg-emerald-50 text-emerald-700",
  },
  cancelled: { label: "Đã huỷ", className: "bg-gray-100 text-gray-500" },
};

export function AppointmentsClient({
  appointments,
}: {
  appointments: SerializedAppointment[];
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleStatus(
    id: string,
    status: "confirmed" | "completed" | "cancelled"
  ) {
    setFeedback(null);
    startTransition(async () => {
      const res = await updateAppointmentStatusAction(id, status);
      if (res.success) setFeedback(res.success);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Lịch hẹn xem phòng ({appointments.length})
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Khách đặt lịch từ trang cho thuê công khai{" "}
          <code>/cho-thue/[slug]</code> sẽ xuất hiện tại đây.
        </p>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback}
        </div>
      )}

      {appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Calendar className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-gray-900">
            Chưa có lịch hẹn xem phòng nào
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Vào Quản lý nhà → chọn phòng trống → bấm &ldquo;Đăng phòng tìm khách&rdquo; để chia sẻ link cho thuê.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((apt) => {
            const badge = STATUS_META[apt.status];
            return (
              <div
                key={apt.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-gray-900">
                      {apt.visitorName}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <Phone className="h-3 w-3" />
                      {apt.visitorPhone}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Xem <strong>Phòng {apt.roomCode}</strong> ({apt.propertyName}) · Hẹn lúc:{" "}
                    <strong>
                      {new Date(apt.scheduledAt).toLocaleString("vi-VN")}
                    </strong>
                  </p>
                  {apt.note && (
                    <p className="text-xs italic text-gray-500">
                      Ghi chú: {apt.note}
                    </p>
                  )}
                </div>

                {apt.status !== "completed" && apt.status !== "cancelled" && (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {apt.status === "pending" && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleStatus(apt.id, "confirmed")}
                        className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Xác nhận
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleStatus(apt.id, "completed")}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Đã xem xong
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleStatus(apt.id, "cancelled")}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Huỷ
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
