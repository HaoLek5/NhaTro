"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  Loader2,
  Printer,
  XCircle,
} from "lucide-react";
import {
  cancelContractAction,
  markPaperSignedAction,
  ownerSignContractAction,
} from "@/modules/contracts/actions";
import { SignaturePad } from "@/modules/contracts/components/SignaturePad";

interface ContractDetailClientProps {
  contract: {
    id: string;
    title: string;
    verificationCode: string;
    status: "draft" | "pending_signature" | "signed" | "cancelled";
    renderedContent: string;
    ownerSignatureData: string | null;
    ownerSignedAt: string | null;
    tenantSignatureData: string | null;
    tenantSignedAt: string | null;
    signToken: string;
    signTokenExpiresAt: string | null;
    ownerName: string;
    tenantName: string;
    roomCode: string;
    propertyName: string;
  };
  appUrl: string;
}

const STATUS_META = {
  draft: { label: "Bản nháp", className: "bg-gray-100 text-gray-700" },
  pending_signature: {
    label: "Chờ khách ký",
    className: "bg-amber-50 text-amber-700",
  },
  signed: { label: "Đã ký", className: "bg-emerald-50 text-emerald-700" },
  cancelled: { label: "Đã huỷ", className: "bg-red-50 text-red-700" },
};

export function ContractDetailClient({
  contract,
  appUrl,
}: ContractDetailClientProps) {
  const router = useRouter();
  const [ownerSig, setOwnerSig] = useState("");
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  const signUrl = `${appUrl.replace(/\/$/, "")}/ky-hop-dong/${contract.signToken}`;
  const badge = STATUS_META[contract.status];

  function handleOwnerSign() {
    setFeedback({});
    startTransition(async () => {
      const res = await ownerSignContractAction({
        contractId: contract.id,
        signatureDataUrl: ownerSig,
      });
      if (res.error) setFeedback({ error: res.error });
      else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  function handlePaperSigned() {
    if (!window.confirm("Xác nhận hai bên đã ký trực tiếp trên bản giấy?")) return;
    setFeedback({});
    startTransition(async () => {
      const res = await markPaperSignedAction(contract.id);
      if (res.error) setFeedback({ error: res.error });
      else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  function handleCancel() {
    if (!window.confirm("Huỷ bản hợp đồng này?")) return;
    setFeedback({});
    startTransition(async () => {
      const res = await cancelContractAction(contract.id);
      if (res.error) setFeedback({ error: res.error });
      else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center print:hidden">
        <div>
          <Link
            href="/app/hop-dong"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-emerald-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách hợp đồng
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-gray-900">{contract.title}</h1>
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-semibold ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            Mã xác thực:{" "}
            <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono font-semibold text-gray-800">
              {contract.verificationCode}
            </code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            <Printer className="h-4 w-4" />
            In / Lưu PDF
          </button>
          {contract.status !== "signed" && contract.status !== "cancelled" && (
            <>
              <button
                type="button"
                disabled={isPending}
                onClick={handlePaperSigned}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <FileCheck2 className="h-4 w-4" />
                Hai bên đã ký giấy
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <XCircle className="h-4 w-4" />
                Huỷ bản này
              </button>
            </>
          )}
        </div>
      </div>

      {feedback.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden">
          {feedback.error}
        </div>
      )}
      {feedback.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback.success}
        </div>
      )}

      {/* Link ký gửi khách khi đang pending_signature */}
      {contract.status === "pending_signature" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 print:hidden">
          <h2 className="text-sm font-bold text-amber-950">
            Gửi link ký điện tử cho khách ({contract.tenantName})
          </h2>
          <p className="mt-0.5 text-xs text-amber-800">
            Khách mở link, xác thực bằng <strong>4 số cuối CCCD</strong> và ký trực tiếp trên điện thoại (hiệu lực 7 ngày).
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code className="flex-1 truncate rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-gray-800">
              {signUrl}
            </code>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(signUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? "Đã chép link" : "Chép link ký"}
            </button>
            <Link
              href={`/ky-hop-dong/${contract.signToken}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Mở trang ký
            </Link>
          </div>
        </div>
      )}

      {/* Khung ký Bên A (khi là draft) */}
      {contract.status === "draft" && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-xs print:hidden">
          <h2 className="mb-1 text-base font-bold text-gray-900">
            Ký điện tử Bên A & Gửi khách
          </h2>
          <p className="mb-4 text-xs text-gray-500">
            Sau khi bạn ký xác nhận Bên A, hệ thống sẽ tạo link ký 7 ngày để gửi cho khách thuê.
          </p>
          <SignaturePad
            label={`Chữ ký Bên A (${contract.ownerName})`}
            onChange={setOwnerSig}
          />
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={isPending || !ownerSig}
              onClick={handleOwnerSign}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Ký Bên A & Tạo link gửi khách
            </button>
          </div>
        </div>
      )}

      {/* Nội dung văn bản hợp đồng (in ấn được) */}
      <article className="rounded-2xl border border-gray-200 bg-white p-8 shadow-xs print:border-0 print:p-0 print:shadow-none">
        <div className="whitespace-pre-line text-sm leading-relaxed text-gray-800">
          {contract.renderedContent}
        </div>

        {/* Khu vực chữ ký 2 bên */}
        <div className="mt-10 grid grid-cols-2 gap-8 border-t border-gray-200 pt-8 text-center text-xs">
          <div>
            <p className="font-bold uppercase text-gray-900">ĐẠI DIỆN BÊN A</p>
            <p className="text-gray-500">(Chủ nhà / Bên cho thuê)</p>
            <div className="my-4 flex h-28 items-center justify-center">
              {contract.ownerSignatureData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={contract.ownerSignatureData}
                  alt="Chữ ký Bên A"
                  className="max-h-24 object-contain"
                />
              ) : (
                <span className="italic text-gray-400">
                  {contract.status === "signed" ? "(Đã ký bản giấy)" : "(Chưa ký)"}
                </span>
              )}
            </div>
            <p className="font-semibold text-gray-900">{contract.ownerName}</p>
            {contract.ownerSignedAt && (
              <p className="text-[11px] text-gray-400">
                Ký lúc: {new Date(contract.ownerSignedAt).toLocaleString("vi-VN")}
              </p>
            )}
          </div>

          <div>
            <p className="font-bold uppercase text-gray-900">ĐẠI DIỆN BÊN B</p>
            <p className="text-gray-500">(Khách thuê)</p>
            <div className="my-4 flex h-28 items-center justify-center">
              {contract.tenantSignatureData ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={contract.tenantSignatureData}
                  alt="Chữ ký Bên B"
                  className="max-h-24 object-contain"
                />
              ) : (
                <span className="italic text-gray-400">
                  {contract.status === "signed" ? "(Đã ký bản giấy)" : "(Chờ khách ký)"}
                </span>
              )}
            </div>
            <p className="font-semibold text-gray-900">{contract.tenantName}</p>
            {contract.tenantSignedAt && (
              <p className="text-[11px] text-gray-400">
                Ký lúc: {new Date(contract.tenantSignedAt).toLocaleString("vi-VN")}
              </p>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
