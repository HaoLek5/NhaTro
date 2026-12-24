"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Wrench } from "lucide-react";
import { reportIssueFromPortalAction } from "@/modules/issues/actions";

interface TenantPortalWidgetsProps {
  slug: string;
}

export function TenantPortalWidgets({ slug }: TenantPortalWidgetsProps) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  function handleIssueSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    startTransition(async () => {
      const res = await reportIssueFromPortalAction(fd);
      if (res.error) setFeedback({ error: res.error });
      else {
        setFeedback({ success: res.success });
        form.reset();
        setOpen(false);
      }
    });
  }

  return (
    <div className="space-y-3 print:hidden">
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

      <button
        type="button"
        onClick={() => {
          setFeedback({});
          setOpen((prev) => !prev);
        }}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs font-semibold text-gray-800 shadow-xs transition hover:border-amber-300 hover:bg-amber-50/50"
      >
        <Wrench className="h-4 w-4 text-amber-600" />
        Báo hư hỏng / Sự cố phòng
      </button>

      {open && (
        <form
          onSubmit={handleIssueSubmit}
          className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs"
        >
          <input type="hidden" name="slug" value={slug} />
          <h3 className="text-sm font-bold text-gray-900">
            Báo hư hỏng tới chủ nhà
          </h3>
          <p className="mt-0.5 text-xs text-gray-500">
            Mô tả tình trạng thiết bị hỏng để chủ nhà sắp xếp sửa chữa sớm.
          </p>
          <textarea
            name="description"
            rows={3}
            required
            placeholder="Ví dụ: Máy lạnh phòng bị chảy nước, bóng đèn nhà tắm không sáng..."
            className="mt-3 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-medium text-gray-600"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Gửi báo hỏng
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
