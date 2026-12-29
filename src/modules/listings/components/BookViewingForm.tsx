"use client";

import { useState, useTransition } from "react";
import { Calendar, CheckCircle2, Loader2 } from "lucide-react";
import { createViewingAppointmentAction } from "@/modules/listings/actions";

export function BookViewingForm({ slug }: { slug: string }) {
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    startTransition(async () => {
      const res = await createViewingAppointmentAction(fd);
      if (res.error) setFeedback({ error: res.error });
      else {
        setFeedback({ success: res.success });
        form.reset();
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs"
    >
      <input type="hidden" name="slug" value={slug} />
      <div className="flex items-center gap-2 text-base font-bold text-gray-900">
        <Calendar className="h-5 w-5 text-emerald-600" />
        Đặt lịch hẹn xem phòng
      </div>

      {feedback.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {feedback.error}
        </div>
      )}
      {feedback.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback.success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Họ tên của bạn *
          </label>
          <input
            name="visitorName"
            type="text"
            required
            placeholder="Nguyễn Văn A"
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Số điện thoại / Zalo *
          </label>
          <input
            name="visitorPhone"
            type="tel"
            required
            placeholder="0901234567"
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-700">
          Thời gian muốn ghé xem *
        </label>
        <input
          name="scheduledAt"
          type="datetime-local"
          required
          className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-700">
          Ghi chú thêm (tuỳ chọn)
        </label>
        <input
          name="note"
          type="text"
          placeholder="Đi 2 người, muốn dọn vào đầu tháng..."
          className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Gửi lịch hẹn xem phòng
      </button>
    </form>
  );
}
