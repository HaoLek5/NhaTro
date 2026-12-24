"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto my-12 flex max-w-md flex-col items-center rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="text-base font-bold text-gray-900">
        Có lỗi xảy ra khi tải trang
      </h2>
      <p className="mt-1 text-xs text-gray-500">
        Vui lòng thử tải lại hoặc kiểm tra kết nối cơ sở dữ liệu.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Thử lại
      </button>
    </div>
  );
}
