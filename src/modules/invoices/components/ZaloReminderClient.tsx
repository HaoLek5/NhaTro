"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import { formatPeriodLabel, formatVnd } from "@/lib/format";
import { buildZaloReminderMessage } from "@/lib/calculations";
import { markInvoiceRemindedAction } from "@/modules/invoices/actions";

export interface RemindInvoiceRow {
  id: string;
  roomCode: string;
  propertyName: string;
  tenantName: string;
  tenantPhone: string | null;
  period: string;
  totalAmount: number;
  paidAmount: number;
  remaining: number;
  dueDate: string;
  transferCode: string;
  publicSlug: string;
  status: string;
  zaloRemindedAt: string | null;
}

interface ZaloReminderClientProps {
  period: string;
  rows: RemindInvoiceRow[];
  bankInfo: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
  } | null;
  appUrl: string;
}

export function ZaloReminderClient({
  period,
  rows,
  bankInfo,
  appUrl,
}: ZaloReminderClientProps) {
  const router = useRouter();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedBulk, setCopiedBulk] = useState(false);
  const [isPending, startTransition] = useTransition();

  function buildMessageForRow(row: RemindInvoiceRow) {
    const publicUrl = `${appUrl.replace(/\/$/, "")}/hd/${row.publicSlug}`;
    return buildZaloReminderMessage({
      tenantName: row.tenantName,
      roomCode: row.roomCode,
      propertyName: row.propertyName,
      period: row.period,
      totalAmount: row.totalAmount,
      paidAmount: row.paidAmount,
      dueDate: new Date(row.dueDate).toLocaleDateString("vi-VN"),
      transferCode: row.transferCode,
      publicUrl,
      bankInfo,
    });
  }

  async function handleCopySingle(row: RemindInvoiceRow) {
    await navigator.clipboard.writeText(buildMessageForRow(row));
    setCopiedId(row.id);
    setTimeout(() => setCopiedId(null), 2500);

    startTransition(async () => {
      await markInvoiceRemindedAction(row.id);
      router.refresh();
    });
  }

  async function handleCopyAll() {
    const combined = rows
      .map(
        (r) =>
          `--- P.${r.roomCode} (${r.tenantName}${r.tenantPhone ? ` - ${r.tenantPhone}` : ""}) ---\n${buildMessageForRow(r)}`
      )
      .join("\n\n");
    await navigator.clipboard.writeText(combined);
    setCopiedBulk(true);
    setTimeout(() => setCopiedBulk(false), 2500);
  }

  const totalDebt = rows.reduce((s, r) => s + r.remaining, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Nhắc Zalo hàng loạt · {formatPeriodLabel(period)}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Gom toàn bộ phòng còn nợ trong kỳ ({rows.length} phòng ·{" "}
            <strong className="text-red-600">{formatVnd(totalDebt)}</strong>) để copy tin gửi Zalo chỉ trong 1 chạm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={period}
            onChange={(e) => {
              if (e.target.value) {
                router.push(`/app/nhac-zalo?period=${e.target.value}`);
              }
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emerald-600"
          />
          {rows.length > 0 && (
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {copiedBulk ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedBulk
                ? "Đã chép toàn bộ!"
                : `Chép tất cả (${rows.length} tin)`}
            </button>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-gray-900">
            Không còn phòng nào cần nhắc trong kỳ {formatPeriodLabel(period)}!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => {
            const isCopied = copiedId === row.id;
            return (
              <div
                key={row.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/app/hoa-don/${row.id}`}
                      className="font-bold text-gray-900 hover:text-emerald-700 hover:underline"
                    >
                      Phòng {row.roomCode} · {row.tenantName}
                    </Link>
                    <span className="text-xs text-gray-500">
                      ({row.propertyName})
                    </span>
                    {row.status === "overdue" && (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                        Quá hạn
                      </span>
                    )}
                    {row.zaloRemindedAt ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                        Đã nhắc:{" "}
                        {new Date(row.zaloRemindedAt).toLocaleString("vi-VN")}
                      </span>
                    ) : (
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-500">
                        Chưa nhắc
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600">
                    Còn thiếu:{" "}
                    <strong className="text-red-600">
                      {formatVnd(row.remaining)}
                    </strong>{" "}
                    · Hạn: {new Date(row.dueDate).toLocaleDateString("vi-VN")}
                    {row.tenantPhone ? ` · Zalo/SĐT: ${row.tenantPhone}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/hd/${row.publicSlug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Link HĐ
                  </Link>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleCopySingle(row)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isCopied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <MessageSquare className="h-3.5 w-3.5" />
                    )}
                    {isCopied ? "Đã chép tin!" : "Chép tin gửi Zalo"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
