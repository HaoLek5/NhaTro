"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Loader2,
  MessageSquare,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Trash2,
  Wallet,
} from "lucide-react";
import { formatPeriodLabel, formatVnd } from "@/lib/format";
import { buildZaloReminderMessage } from "@/lib/calculations";
import { buildVietQrUrl } from "@/lib/vietqr";
import {
  regenerateInvoiceSlugAction,
  updateInvoiceItemsAction,
} from "@/modules/invoices/actions";
import {
  cancelPaymentAction,
  recordPaymentAction,
} from "@/modules/payments/actions";

export interface SerializedInvoiceItem {
  id: string;
  itemType: "rent" | "elec" | "water" | "service" | "parking" | "surcharge";
  label: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface SerializedInvoicePayment {
  id: string;
  amount: number;
  paidAt: string;
  method: "cash" | "bank_transfer" | "qr" | "other";
  note: string | null;
  status: "completed" | "cancelled";
}

export interface SerializedInvoiceDetail {
  id: string;
  period: string;
  transferCode: string;
  publicSlug: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: "unpaid" | "partial" | "overdue" | "paid" | "cancelled";
  note: string | null;
  roomCode: string;
  propertyId: string;
  propertyName: string;
  tenantName: string;
  tenantPhone: string | null;
  items: SerializedInvoiceItem[];
  payments: SerializedInvoicePayment[];
  bankInfo: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
  } | null;
  appUrl: string;
}

const METHOD_LABEL: Record<SerializedInvoicePayment["method"], string> = {
  bank_transfer: "Chuyển khoản",
  cash: "Tiền mặt",
  qr: "VietQR",
  other: "Khác",
};

const STATUS_BADGE: Record<
  SerializedInvoiceDetail["status"],
  { label: string; className: string }
> = {
  paid: { label: "Đã trả", className: "bg-emerald-50 text-emerald-700" },
  partial: { label: "Trả một phần", className: "bg-blue-50 text-blue-700" },
  unpaid: { label: "Chờ thanh toán", className: "bg-amber-50 text-amber-700" },
  overdue: { label: "Quá hạn", className: "bg-red-50 text-red-700" },
  cancelled: { label: "Đã huỷ", className: "bg-gray-100 text-gray-500" },
};

export function InvoiceDetailClient({
  invoice,
}: {
  invoice: SerializedInvoiceDetail;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [items, setItems] = useState(
    invoice.items.map((i) => ({
      itemType: i.itemType,
      label: i.label,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    }))
  );
  const [note, setNote] = useState(invoice.note ?? "");
  const [slug, setSlug] = useState(invoice.publicSlug);
  const [copiedZalo, setCopiedZalo] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  const publicUrl = `${invoice.appUrl.replace(/\/$/, "")}/hd/${slug}`;
  const dueDateDisplay = new Date(invoice.dueDate).toLocaleDateString("vi-VN");
  const liveTotal = editing
    ? items.reduce((sum, i) => sum + Math.round(i.quantity * i.unitPrice), 0)
    : invoice.totalAmount;
  const remaining = Math.max(0, liveTotal - invoice.paidAmount);

  const qrUrl =
    invoice.bankInfo && remaining > 0
      ? buildVietQrUrl({
          bankCode: invoice.bankInfo.bankCode,
          accountNumber: invoice.bankInfo.accountNumber,
          accountName: invoice.bankInfo.accountName,
          amount: remaining,
          addInfo: invoice.transferCode,
        })
      : null;

  async function handleCopyZalo() {
    const text = buildZaloReminderMessage({
      tenantName: invoice.tenantName,
      roomCode: invoice.roomCode,
      propertyName: invoice.propertyName,
      period: invoice.period,
      totalAmount: invoice.totalAmount,
      paidAmount: invoice.paidAmount,
      dueDate: dueDateDisplay,
      transferCode: invoice.transferCode,
      publicUrl,
      bankInfo: invoice.bankInfo,
    });
    await navigator.clipboard.writeText(text);
    setCopiedZalo(true);
    setTimeout(() => setCopiedZalo(false), 2500);
  }

  async function handleCopyLink() {
    await navigator.clipboard.writeText(publicUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  }

  function handleRegenerateSlug() {
    if (
      !window.confirm(
        "Tạo link mới sẽ vô hiệu hoá link cũ đã gửi trước đó. Bạn chắc chắn muốn đổi?"
      )
    ) {
      return;
    }
    setFeedback({});
    startTransition(async () => {
      const res = await regenerateInvoiceSlugAction(invoice.id);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        if (res.publicSlug) setSlug(res.publicSlug);
        setFeedback({ success: res.success });
      }
    });
  }

  function handleSaveItems() {
    setFeedback({});
    startTransition(async () => {
      const res = await updateInvoiceItemsAction({
        invoiceId: invoice.id,
        note,
        items,
      });
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        setEditing(false);
        router.refresh();
      }
    });
  }

  function handleRecordPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    const formEl = e.currentTarget;
    startTransition(async () => {
      const res = await recordPaymentAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        formEl.reset();
        router.refresh();
      }
    });
  }

  function handleCancelPayment(paymentId: string) {
    if (!window.confirm("Huỷ phiếu thu này và hoàn lại công nợ hoá đơn?")) {
      return;
    }
    setFeedback({});
    startTransition(async () => {
      const res = await cancelPaymentAction(paymentId);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  const badge = STATUS_BADGE[invoice.status];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center print:hidden">
        <div>
          <Link
            href={`/app/hoa-don?period=${invoice.period}`}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-emerald-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại danh sách hoá đơn
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900">
              Hoá đơn P.{invoice.roomCode} · {formatPeriodLabel(invoice.period)}
            </h1>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {invoice.propertyName} · Khách:{" "}
            <strong className="text-gray-800">{invoice.tenantName}</strong>
            {invoice.tenantPhone ? ` (${invoice.tenantPhone})` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyZalo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            {copiedZalo ? (
              <Check className="h-4 w-4" />
            ) : (
              <MessageSquare className="h-4 w-4" />
            )}
            {copiedZalo ? "Đã chép tin Zalo!" : "Sao chép tin Zalo"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
          >
            <Printer className="h-4 w-4" />
            In / Lưu PDF
          </button>
        </div>
      </div>

      {/* Mốc trạng thái kiểu MONA House */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-gray-200 bg-white p-4 text-xs print:hidden">
        <div className="flex items-center gap-2 font-semibold text-emerald-700">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
            1
          </span>
          Đã tạo hoá đơn
        </div>
        <div
          className={`flex items-center gap-2 font-semibold ${
            invoice.status === "paid" ? "text-emerald-700" : "text-amber-600"
          }`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full ${
              invoice.status === "paid"
                ? "bg-emerald-600 text-white"
                : "bg-amber-500 text-white"
            }`}
          >
            2
          </span>
          {invoice.status === "partial" ? "Đã trả một phần" : "Chờ thanh toán"}
        </div>
        <div
          className={`flex items-center gap-2 font-semibold ${
            invoice.status === "paid" ? "text-emerald-700" : "text-gray-400"
          }`}
        >
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full ${
              invoice.status === "paid"
                ? "bg-emerald-600 text-white"
                : "bg-gray-200 text-gray-500"
            }`}
          >
            3
          </span>
          Hoàn tất đối soát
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Cột trái: Chi tiết khoản thu */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Chi tiết các khoản thu
                </h2>
                <p className="text-xs text-gray-500">
                  Hạn thanh toán: <strong>{dueDateDisplay}</strong> · Mã CK:{" "}
                  <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-gray-800">
                    {invoice.transferCode}
                  </code>
                </p>
              </div>

              {!editing ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 print:hidden"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Sửa hoá đơn
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setItems(
                      invoice.items.map((i) => ({
                        itemType: i.itemType,
                        label: i.label,
                        quantity: i.quantity,
                        unitPrice: i.unitPrice,
                      }))
                    );
                    setNote(invoice.note ?? "");
                  }}
                  className="text-xs font-medium text-gray-500 hover:text-gray-800"
                >
                  Huỷ sửa
                </button>
              )}
            </div>

            {!editing ? (
              <div className="divide-y divide-gray-100 text-sm">
                {invoice.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div>
                      <p className="font-medium text-gray-900">{item.label}</p>
                      {item.quantity !== 1 && (
                        <p className="text-xs text-gray-500">
                          {item.quantity} × {formatVnd(item.unitPrice)}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-semibold text-gray-900">
                      {formatVnd(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 p-2.5"
                  >
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, label: e.target.value } : row
                          )
                        )
                      }
                      placeholder="Tên khoản thu"
                      className="col-span-5 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="number"
                      step="any"
                      min={0}
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, quantity: Number(e.target.value) || 0 }
                              : row
                          )
                        )
                      }
                      className="col-span-2 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="number"
                      step={1000}
                      value={item.unitPrice}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? {
                                  ...row,
                                  unitPrice: Number(e.target.value) || 0,
                                }
                              : row
                          )
                        )
                      }
                      className="col-span-3 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <div className="col-span-2 flex items-center justify-end gap-1">
                      <span className="text-xs font-semibold text-gray-700">
                        {formatVnd(Math.round(item.quantity * item.unitPrice))}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="rounded p-1 text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => [
                      ...prev,
                      {
                        itemType: "surcharge",
                        label: "Phụ phí khác",
                        quantity: 1,
                        unitPrice: 0,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-emerald-500 hover:text-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm dòng khoản thu / giảm trừ
                </button>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Ghi chú trên hoá đơn
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú gửi khách..."
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={handleSaveItems}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Lưu hoá đơn
                  </button>
                </div>
              </div>
            )}

            {/* Tổng kết tiền */}
            <div className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Tổng cộng</span>
                <span className="font-bold text-gray-900">
                  {formatVnd(liveTotal)}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Đã thanh toán</span>
                <span className="font-semibold text-emerald-700">
                  {formatVnd(invoice.paidAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-dashed border-gray-200 pt-2 text-base font-bold">
                <span className="text-gray-900">Còn thiếu</span>
                <span
                  className={
                    remaining > 0 ? "text-red-600" : "text-emerald-700"
                  }
                >
                  {formatVnd(remaining)}
                </span>
              </div>
            </div>

            {invoice.note && !editing && (
              <p className="mt-4 rounded-xl bg-gray-50 px-3.5 py-2.5 text-xs text-gray-600">
                <strong>Ghi chú:</strong> {invoice.note}
              </p>
            )}
          </div>

          {/* Ghi tiền khách trả & Lịch sử phiếu thu */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs print:hidden">
            <div className="mb-3 flex items-center gap-2">
              <Wallet className="h-4 w-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-gray-900">
                Thu tiền & Lịch sử thanh toán
              </h3>
            </div>

            {remaining > 0 && (
              <form
                onSubmit={handleRecordPayment}
                className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
              >
                <input type="hidden" name="invoiceId" value={invoice.id} />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Số tiền khách trả (đ)
                    </label>
                    <input
                      name="amount"
                      type="number"
                      min={1000}
                      step={1000}
                      required
                      defaultValue={remaining}
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Hình thức
                    </label>
                    <select
                      name="method"
                      defaultValue="qr"
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    >
                      <option value="qr">VietQR</option>
                      <option value="bank_transfer">Chuyển khoản</option>
                      <option value="cash">Tiền mặt</option>
                      <option value="other">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Ghi chú (tuỳ chọn)
                    </label>
                    <input
                      name="note"
                      type="text"
                      placeholder="Khách CK đợt 1..."
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isPending && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Ghi nhận đã thu
                  </button>
                </div>
              </form>
            )}

            {invoice.payments.length === 0 ? (
              <p className="text-xs text-gray-500">
                Chưa có phiếu thu nào cho hoá đơn này.
              </p>
            ) : (
              <div className="divide-y divide-gray-100 text-xs">
                {invoice.payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div>
                      <p
                        className={`font-semibold ${
                          p.status === "cancelled"
                            ? "text-gray-400 line-through"
                            : "text-emerald-700"
                        }`}
                      >
                        +{formatVnd(p.amount)} · {METHOD_LABEL[p.method]}
                      </p>
                      <p className="text-gray-500">
                        {new Date(p.paidAt).toLocaleString("vi-VN")}
                        {p.note ? ` · ${p.note}` : ""}
                      </p>
                    </div>
                    {p.status === "completed" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleCancelPayment(p.id)}
                        className="rounded-lg border border-red-200 px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50"
                      >
                        Huỷ phiếu
                      </button>
                    ) : (
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-500">
                        Đã huỷ
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Link hoá đơn cho khách kiểu MONA House */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs print:hidden">
            <h3 className="text-sm font-bold text-gray-900">
              Link hoá đơn cho khách (không cần đăng nhập)
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Khách bấm vào link để xem chi tiết từng khoản và quét mã VietQR trên điện thoại.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <code className="flex-1 truncate rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-700">
                {publicUrl}
              </code>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedLink ? "Đã chép" : "Chép link"}
              </button>
              <Link
                href={`/hd/${slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Mở xem
              </Link>
              <button
                type="button"
                disabled={isPending}
                onClick={handleRegenerateSlug}
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Đổi link
              </button>
            </div>
          </div>
        </div>

        {/* Cột phải: Mã VietQR */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
            <QrCode className="h-4 w-4 text-emerald-600" />
            Mã VietQR thanh toán
          </div>
          {qrUrl ? (
            <div className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrUrl}
                alt="Mã VietQR hoá đơn"
                className="w-full max-w-[240px] rounded-lg bg-white p-1 shadow-xs"
              />
              <div className="mt-3 w-full space-y-1 text-center text-xs text-gray-600">
                <p className="font-bold text-gray-900">
                  {invoice.bankInfo?.bankCode} ·{" "}
                  {invoice.bankInfo?.accountNumber}
                </p>
                <p>{invoice.bankInfo?.accountName}</p>
                <p className="pt-1 text-emerald-700">
                  Nội dung CK: <strong>{invoice.transferCode}</strong>
                </p>
              </div>
            </div>
          ) : remaining <= 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-xl bg-emerald-50 text-center text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="mb-2 h-8 w-8" />
              Hoá đơn này đã thanh toán đủ!
            </div>
          ) : (
            <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-center text-xs text-gray-500">
              <p>Chưa cấu hình tài khoản ngân hàng nhận tiền.</p>
              <Link
                href="/app/cai-dat"
                className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
              >
                Cài đặt VietQR ngay
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
