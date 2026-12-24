"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { formatPeriodLabel, formatVnd } from "@/lib/format";
import {
  cancelPaymentAction,
  recordPaymentAction,
} from "@/modules/payments/actions";
import {
  createExpenseAction,
  deleteExpenseAction,
} from "@/modules/expenses/actions";

export interface UnpaidInvoiceOption {
  id: string;
  roomCode: string;
  propertyName: string;
  tenantName: string;
  remaining: number;
  dueDate: string;
  status: string;
}

export interface CashbookTx {
  id: string;
  kind: "income" | "expense";
  date: string;
  title: string;
  subtitle: string;
  amount: number;
  methodLabel?: string;
  invoiceId?: string;
}

interface CashbookClientProps {
  period: string;
  totalIncome: number;
  totalExpense: number;
  totalReceivable: number;
  unpaidInvoices: UnpaidInvoiceOption[];
  transactions: CashbookTx[];
  properties: { id: string; name: string }[];
}

function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function CashbookClient({
  period,
  totalIncome,
  totalExpense,
  totalReceivable,
  unpaidInvoices,
  transactions,
  properties,
}: CashbookClientProps) {
  const router = useRouter();
  const [modal, setModal] = useState<"income" | "expense" | null>(null);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(
    unpaidInvoices[0]?.id ?? ""
  );
  const [incomeAmount, setIncomeAmount] = useState<number>(
    unpaidInvoices[0]?.remaining ?? 0
  );
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  const netCash = totalIncome - totalExpense;

  function openIncomeModal(inv?: UnpaidInvoiceOption) {
    const target = inv ?? unpaidInvoices[0];
    setSelectedInvoiceId(target?.id ?? "");
    setIncomeAmount(target?.remaining ?? 0);
    setFeedback({});
    setModal("income");
  }

  function handleRecordIncome(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await recordPaymentAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        setModal(null);
        router.refresh();
      }
    });
  }

  function handleCreateExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createExpenseAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        setModal(null);
        router.refresh();
      }
    });
  }

  function handleUndoTx(tx: CashbookTx) {
    const msg =
      tx.kind === "income"
        ? "Huỷ phiếu thu này và hoàn công nợ hoá đơn?"
        : "Xoá khoản chi này khỏi sổ?";
    if (!window.confirm(msg)) return;
    setFeedback({});
    startTransition(async () => {
      const res =
        tx.kind === "income"
          ? await cancelPaymentAction(tx.id)
          : await deleteExpenseAction(tx.id);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        router.refresh();
      }
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Sổ Thu chi · {formatPeriodLabel(period)}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Ghi nhận tiền khách đóng và các khoản chi sửa chữa, vận hành hàng tháng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={period}
            onChange={(e) => {
              if (e.target.value) {
                router.push(`/app/thu-chi?period=${e.target.value}`);
              }
            }}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emerald-600"
          />
          <button
            type="button"
            onClick={() => openIncomeModal()}
            disabled={unpaidInvoices.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Thu tiền
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedback({});
              setModal("expense");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <Minus className="h-4 w-4" />
            Ghi chi
          </button>
        </div>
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

      {/* 4 KPI Cards kiểu MONA House */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Thu tháng này</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700">
            +{formatVnd(totalIncome)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">Chi tháng này</p>
          <p className="mt-1.5 text-2xl font-bold text-red-600">
            −{formatVnd(totalExpense)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">
            Còn lại (Thu − Chi)
          </p>
          <p
            className={`mt-1.5 text-2xl font-bold ${
              netCash >= 0 ? "text-gray-900" : "text-red-600"
            }`}
          >
            {formatVnd(netCash)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-gray-500">
            Khách còn nợ kỳ này
          </p>
          <p className="mt-1.5 text-2xl font-bold text-amber-600">
            {formatVnd(totalReceivable)}
          </p>
        </div>
      </div>

      {/* Phòng cần thu */}
      {unpaidInvoices.length > 0 && (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-gray-900">
            Phòng cần thu ({unpaidInvoices.length})
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unpaidInvoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-3.5"
              >
                <div className="min-w-0">
                  <Link
                    href={`/app/hoa-don/${inv.id}`}
                    className="font-bold text-gray-900 hover:text-emerald-700"
                  >
                    P.{inv.roomCode} · {inv.tenantName}
                  </Link>
                  <p className="text-xs text-gray-500">
                    Còn thiếu:{" "}
                    <strong className="text-red-600">
                      {formatVnd(inv.remaining)}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openIncomeModal(inv)}
                  className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Thu tiền
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sổ giao dịch */}
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
        <div className="border-b border-gray-100 px-5 py-3.5">
          <h2 className="text-sm font-bold text-gray-900">
            Sổ giao dịch {formatPeriodLabel(period)} ({transactions.length})
          </h2>
        </div>

        {transactions.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-gray-500">
            Chưa có giao dịch thu chi nào trong kỳ {formatPeriodLabel(period)}.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {transactions.map((tx) => (
              <div
                key={`${tx.kind}-${tx.id}`}
                className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-gray-50/60"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      tx.kind === "income"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {tx.kind === "income" ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {tx.invoiceId ? (
                        <Link
                          href={`/app/hoa-don/${tx.invoiceId}`}
                          className="hover:text-emerald-700 hover:underline"
                        >
                          {tx.title}
                        </Link>
                      ) : (
                        tx.title
                      )}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(tx.date).toLocaleDateString("vi-VN")} ·{" "}
                      {tx.subtitle}
                      {tx.methodLabel ? ` · ${tx.methodLabel}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-bold ${
                      tx.kind === "income"
                        ? "text-emerald-700"
                        : "text-red-600"
                    }`}
                  >
                    {tx.kind === "income" ? "+" : "−"}
                    {formatVnd(tx.amount)}
                  </span>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleUndoTx(tx)}
                    title={tx.kind === "income" ? "Huỷ phiếu thu" : "Xoá khoản chi"}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Ghi Thu */}
      {modal === "income" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setModal(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                Ghi tiền khách trả
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRecordIncome} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Chọn hoá đơn
                </label>
                <select
                  name="invoiceId"
                  required
                  value={selectedInvoiceId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedInvoiceId(id);
                    const found = unpaidInvoices.find((i) => i.id === id);
                    if (found) setIncomeAmount(found.remaining);
                  }}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                >
                  {unpaidInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      P.{inv.roomCode} · {inv.tenantName} (còn{" "}
                      {formatVnd(inv.remaining)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số tiền thu (đ)
                  </label>
                  <input
                    name="amount"
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    value={incomeAmount}
                    onChange={(e) =>
                      setIncomeAmount(Number(e.target.value) || 0)
                    }
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-600"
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
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Ghi chú (tuỳ chọn)
                </label>
                <input
                  name="note"
                  type="text"
                  placeholder="Đã đối chiếu sao kê..."
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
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
                  Lưu phiếu thu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ghi Chi */}
      {modal === "expense" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setModal(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900">
                Ghi khoản chi vận hành / sửa chữa
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateExpense} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Chi gì? <span className="text-red-500">*</span>
                </label>
                <input
                  name="description"
                  type="text"
                  required
                  placeholder="Ví dụ: Sửa máy lạnh P.102, thay bóng đèn hành lang..."
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số tiền chi (đ) <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="amount"
                    type="number"
                    min={1000}
                    step={1000}
                    required
                    placeholder="250000"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm font-semibold outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Ngày chi
                  </label>
                  <input
                    name="expenseDate"
                    type="date"
                    required
                    defaultValue={todayIso()}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Thuộc nhà (tuỳ chọn)
                </label>
                <select
                  name="propertyId"
                  defaultValue=""
                  className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                >
                  <option value="">Chi chung toàn hệ thống</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Lưu khoản chi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
