"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { tenantSignContractAction } from "@/modules/contracts/actions";
import { SignaturePad } from "@/modules/contracts/components/SignaturePad";

interface TenantSignClientProps {
  token: string;
  requireCccdLast4: boolean;
  tenantName: string;
}

export function TenantSignClient({
  token,
  requireCccdLast4,
  tenantName,
}: TenantSignClientProps) {
  const [cccdLast4, setCccdLast4] = useState("");
  const [signature, setSignature] = useState("");
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await tenantSignContractAction({
        token,
        cccdLast4,
        signatureDataUrl: signature,
      });
      if (res.error) setFeedback({ error: res.error });
      else setFeedback({ success: res.success });
    });
  }

  if (feedback.success) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-emerald-900">
        <CheckCircle2 className="mb-2 h-10 w-10 text-emerald-600" />
        <p className="text-base font-bold">{feedback.success}</p>
        <p className="mt-1 text-xs">
          Bạn có thể tải lại trang để xem bản hợp đồng đã đủ chữ ký hai bên.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs"
    >
      <div className="flex items-center gap-2 text-sm font-bold text-gray-900">
        <ShieldCheck className="h-5 w-5 text-emerald-600" />
        Xác nhận & Ký điện tử Bên B ({tenantName})
      </div>

      {feedback.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {feedback.error}
        </div>
      )}

      {requireCccdLast4 && (
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-gray-700">
            Nhập 4 số cuối CCCD / CMND để xác thực{" "}
            <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            required
            value={cccdLast4}
            onChange={(e) => setCccdLast4(e.target.value.replace(/\D/g, ""))}
            placeholder="Ví dụ: 1234"
            className="w-40 rounded-xl border border-gray-300 px-3.5 py-2 text-center font-mono text-base font-bold tracking-widest outline-none focus:border-emerald-600"
          />
        </div>
      )}

      <SignaturePad label="Chữ ký của bạn (Bên B)" onChange={setSignature} />

      <button
        type="submit"
        disabled={isPending || !signature}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        Xác nhận ký hợp đồng
      </button>
    </form>
  );
}
