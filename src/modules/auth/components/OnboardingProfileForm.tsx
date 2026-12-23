"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import {
  saveOnboardingProfileAction,
  type ActionState,
} from "@/modules/auth/actions";

const initialState: ActionState = {};

interface OnboardingProfileFormProps {
  defaultDisplayName: string;
  defaultFullName: string;
  defaultSalutation: "anh" | "chi";
}

export function OnboardingProfileForm({
  defaultDisplayName,
  defaultFullName,
  defaultSalutation,
}: OnboardingProfileFormProps) {
  const [state, formAction, pending] = useActionState(
    saveOnboardingProfileAction,
    initialState
  );
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [salutation, setSalutation] = useState<"anh" | "chi">(defaultSalutation);
  const [fullName, setFullName] = useState(defaultFullName);

  const previewSalutation = salutation === "anh" ? "Anh" : "Chị";
  const previewName = displayName.trim() || "Minh";

  return (
    <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" />
          Chào mừng tới NhaTro
        </span>
        <h1 className="mt-3 text-2xl font-bold text-gray-900">
          Anh/chị xưng hô thế nào?
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Để hệ thống hiển thị lời chào tự nhiên và điền sẵn tên chủ nhà lên hoá đơn.
        </p>
      </div>

      {/* Preview banner kiểu MONA House */}
      <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5">
        <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
          Xem trước câu chào
        </p>
        <p className="mt-1 text-base font-semibold text-emerald-950">
          Chào {previewSalutation} {previewName}, hôm nay nhà trọ mình thế nào?
        </p>
      </div>

      {state.error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <form action={formAction} className="space-y-5">
        <div>
          <label
            htmlFor="displayName"
            className="mb-1.5 block text-sm font-medium text-gray-800"
          >
            NhaTro gọi mình là gì? <span className="text-red-500">*</span>
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ví dụ: Hưng, Minh, Lan..."
            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
          />
          <p className="mt-1 text-xs text-gray-500">Tên ngắn 1–2 chữ để gọi cho thân thiện.</p>
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-gray-800">
            Xưng anh hay chị? <span className="text-red-500">*</span>
          </span>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                salutation === "anh"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/15"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="salutation"
                value="anh"
                checked={salutation === "anh"}
                onChange={() => setSalutation("anh")}
                className="sr-only"
              />
              Anh (Nam)
            </label>

            <label
              className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                salutation === "chi"
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-600/15"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="salutation"
                value="chi"
                checked={salutation === "chi"}
                onChange={() => setSalutation("chi")}
                className="sr-only"
              />
              Chị (Nữ)
            </label>
          </div>
        </div>

        <div>
          <label
            htmlFor="fullName"
            className="mb-1.5 block text-sm font-medium text-gray-800"
          >
            Họ tên đầy đủ{" "}
            <span className="font-normal text-gray-400">(tuỳ chọn)</span>
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ví dụ: Nguyễn Văn Minh"
            className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
          />
          <p className="mt-1 text-xs text-gray-500">
            Dùng để in trên hoá đơn PDF gửi cho khách thuê.
          </p>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang lưu...
            </>
          ) : (
            <>
              Tiếp tục vào quản lý nhà
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
