"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  createInternalIssueAction,
  deleteIssueAction,
  toggleIssueStatusAction,
} from "@/modules/issues/actions";

export interface SerializedIssue {
  id: string;
  roomCode: string;
  propertyName: string;
  reportedSource: string;
  reporterName: string | null;
  description: string;
  status: "open" | "resolved";
  createdAt: string;
  resolvedAt: string | null;
}

interface IssuesClientProps {
  issues: SerializedIssue[];
  rooms: { id: string; code: string; propertyName: string }[];
}

export function IssuesClient({ issues, rooms }: IssuesClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  const openCount = issues.filter((i) => i.status === "open").length;
  const resolvedCount = issues.filter((i) => i.status === "resolved").length;
  const filtered = issues.filter((i) => i.status === tab);

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createInternalIssueAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        setShowModal(false);
        router.refresh();
      }
    });
  }

  function handleToggle(id: string) {
    setFeedback({});
    startTransition(async () => {
      const res = await toggleIssueStatusAction(id);
      if (res.error) setFeedback({ error: res.error });
      else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  function handleDelete(id: string) {
    if (!window.confirm("Xoá sự cố này?")) return;
    setFeedback({});
    startTransition(async () => {
      const res = await deleteIssueAction(id);
      if (res.error) setFeedback({ error: res.error });
      else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Sự cố</h1>
          <p className="mt-1 text-sm text-gray-500">
            Tiếp nhận báo hỏng từ cổng hoá đơn của khách hoặc ghi nhận sửa chữa nội bộ.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback({});
            setShowModal(true);
          }}
          disabled={rooms.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Ghi sự cố
        </button>
      </div>

      {feedback.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {feedback.error}
        </div>
      )}
      {feedback.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback.success}
        </div>
      )}

      {/* 2 tabs kiểu MONA House */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setTab("open")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === "open"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Chưa xong ({openCount})
        </button>
        <button
          type="button"
          onClick={() => setTab("resolved")}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === "resolved"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Đã xong ({resolvedCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Wrench className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-gray-900">
            {tab === "open"
              ? "Không có sự cố nào cần xử lý!"
              : "Chưa có sự cố nào đã hoàn thành."}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Khách có thể bấm &ldquo;Báo hư hỏng&rdquo; trực tiếp trên link hoá đơn để gửi về đây.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((issue) => (
            <div
              key={issue.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-gray-900">
                    Phòng {issue.roomCode}
                  </span>
                  <span className="text-xs text-gray-500">
                    · {issue.propertyName}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      issue.reportedSource === "tenant_portal"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {issue.reportedSource === "tenant_portal"
                      ? `Khách báo (${issue.reporterName ?? "Khách"})`
                      : "Chủ ghi nhận"}
                  </span>
                </div>
                <p className="text-sm text-gray-800">{issue.description}</p>
                <p className="text-xs text-gray-400">
                  Báo lúc: {new Date(issue.createdAt).toLocaleString("vi-VN")}
                  {issue.resolvedAt
                    ? ` · Xong lúc: ${new Date(issue.resolvedAt).toLocaleString("vi-VN")}`
                    : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggle(issue.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                    issue.status === "open"
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {issue.status === "open" ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đánh dấu xong
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Mở lại
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(issue.id)}
                  className="rounded-xl p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Ghi sự cố */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setShowModal(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                Ghi sự cố mới
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Phòng <span className="text-red-500">*</span>
                </label>
                <select
                  name="roomId"
                  required
                  className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      P.{r.code} · {r.propertyName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Hư gì? <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  rows={3}
                  required
                  placeholder="Ví dụ: Vòi sen bị rỉ nước, cần thay dây..."
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Lưu sự cố
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
