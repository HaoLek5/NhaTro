"use client";

import { useActionState, useState, useTransition } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  KeyRound,
  Loader2,
  QrCode,
  RefreshCw,
  User,
  Webhook,
} from "lucide-react";
import {
  generateSepayApiKeyAction,
  saveSepayApiKeyAction,
  updateBankAccountAction,
  updateOwnerProfileAction,
  type ActionState,
} from "@/modules/auth/actions";
import {
  buildVietQrUrl,
  normalizeAccountName,
  VIETQR_BANKS,
} from "@/lib/vietqr";

interface SettingsTabsProps {
  user: {
    email: string;
    fullName: string;
    displayName: string | null;
    salutation: "anh" | "chi" | null;
    phone: string | null;
    bankCode: string | null;
    bankAccountNumber: string | null;
    bankAccountName: string | null;
    sepayApiKey: string | null;
  };
  appUrl: string;
}

const initialState: ActionState = {};

export function SettingsTabs({ user, appUrl }: SettingsTabsProps) {
  const [activeTab, setActiveTab] = useState<"profile" | "bank">("profile");

  const [profileState, profileAction, profilePending] = useActionState(
    updateOwnerProfileAction,
    initialState
  );
  const [bankState, bankAction, bankPending] = useActionState(
    updateBankAccountAction,
    initialState
  );
  const [sepayState, sepayAction, sepayPending] = useActionState(
    saveSepayApiKeyAction,
    initialState
  );

  const [bankCode, setBankCode] = useState(user.bankCode ?? "VCB");
  const [accountNumber, setAccountNumber] = useState(
    user.bankAccountNumber ?? ""
  );
  const [accountName, setAccountName] = useState(
    user.bankAccountName ?? normalizeAccountName(user.fullName)
  );
  const [sepayApiKey, setSepayApiKey] = useState(user.sepayApiKey ?? "");
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [isGeneratingKey, startGenerateKey] = useTransition();

  const webhookUrl = `${appUrl.replace(/\/$/, "")}/api/sepay/webhook`;

  const canPreviewQr = Boolean(bankCode && accountNumber.trim().length >= 4);
  const qrPreviewUrl = canPreviewQr
    ? buildVietQrUrl({
        bankCode,
        accountNumber: accountNumber.trim(),
        accountName: normalizeAccountName(accountName),
        amount: 3500000,
        addInfo: "P101-T12",
      })
    : null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Cài đặt</h1>
        <p className="mt-1 text-sm text-gray-500">
          Quản lý thông tin chủ nhà và tài khoản ngân hàng hiển thị mã VietQR trên hoá đơn.
        </p>
      </div>

      {/* Tabs kiểu MONA House */}
      <div className="mb-6 flex gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "profile"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <User className="h-4 w-4" />
          Thông tin chủ nhà
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("bank")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === "bank"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <CreditCard className="h-4 w-4" />
          Tài khoản NH & VietQR
        </button>
      </div>

      {activeTab === "profile" ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
          {profileState.error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {profileState.error}
            </div>
          )}
          {profileState.success && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {profileState.success}
            </div>
          )}

          <form action={profileAction} className="max-w-lg space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Email đăng nhập
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-500"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="displayName"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Tên gọi ngắn
                </label>
                <input
                  id="displayName"
                  name="displayName"
                  type="text"
                  required
                  defaultValue={user.displayName ?? ""}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="salutation"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Xưng hô
                </label>
                <select
                  id="salutation"
                  name="salutation"
                  defaultValue={user.salutation ?? "anh"}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                >
                  <option value="anh">Anh</option>
                  <option value="chi">Chị</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="fullName"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Họ tên đầy đủ (in trên hoá đơn)
              </label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                required
                defaultValue={user.fullName}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-1.5 block text-sm font-medium text-gray-700"
              >
                Số điện thoại / Zalo
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                defaultValue={user.phone ?? ""}
                placeholder="0901234567"
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              />
            </div>

            <button
              type="submit"
              disabled={profilePending}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {profilePending && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu thay đổi
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs lg:col-span-3">
            {bankState.error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {bankState.error}
              </div>
            )}
            {bankState.success && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {bankState.success}
              </div>
            )}

            <form action={bankAction} className="space-y-4">
              <div>
                <label
                  htmlFor="bankCode"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Ngân hàng nhận tiền
                </label>
                <select
                  id="bankCode"
                  name="bankCode"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                >
                  {VIETQR_BANKS.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="bankAccountNumber"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Số tài khoản
                </label>
                <input
                  id="bankAccountNumber"
                  name="bankAccountNumber"
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Ví dụ: 0901234567"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>

              <div>
                <label
                  htmlFor="bankAccountName"
                  className="mb-1.5 block text-sm font-medium text-gray-700"
                >
                  Tên chủ tài khoản (in hoa không dấu)
                </label>
                <input
                  id="bankAccountName"
                  name="bankAccountName"
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value.toUpperCase())}
                  placeholder="NGUYEN VAN MINH"
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                />
              </div>

              <button
                type="submit"
                disabled={bankPending}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {bankPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu tài khoản VietQR
              </button>
            </form>
          </div>

          {/* Preview VietQR */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs lg:col-span-2">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900">
              <QrCode className="h-4 w-4 text-emerald-600" />
              Xem trước mã VietQR
            </div>
            <p className="mb-4 text-xs text-gray-500">
              Thử nghiệm với hoá đơn mẫu 3.500.000đ · Nội dung{" "}
              <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-gray-800">
                P101-T12
              </code>
            </p>

            {qrPreviewUrl ? (
              <div className="flex flex-col items-center rounded-xl border border-gray-100 bg-gray-50 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrPreviewUrl}
                  alt="Xem trước mã VietQR"
                  className="h-60 w-auto rounded-lg bg-white object-contain p-1 shadow-xs"
                />
                <p className="mt-2 text-center text-xs text-gray-500">
                  Mở app ngân hàng quét thử để kiểm tra đúng STK.
                </p>
              </div>
            ) : (
              <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 text-center text-xs text-gray-500">
                Nhập số tài khoản để xem trước mã VietQR tự động.
              </div>
            )}
          </div>

          {/* Tích hợp SePay Webhook kiểu MONA House */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="mb-2 flex items-center gap-2">
              <Webhook className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-gray-900">
                Đối soát chuyển khoản tự động (SePay Webhook)
              </h2>
            </div>
            <p className="mb-4 text-xs text-gray-500">
              Khi khách quét mã VietQR chuyển khoản đúng nội dung (vd{" "}
              <code>P101-T12</code>), SePay sẽ gọi Webhook dưới đây để tự động tạo phiếu thu và đổi hoá đơn sang{" "}
              <strong>Đã trả</strong>.
            </p>

            {sepayState.error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {sepayState.error}
              </div>
            )}
            {sepayState.success && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {sepayState.success}
              </div>
            )}

            <div className="mb-4">
              <label className="mb-1.5 block text-xs font-medium text-gray-700">
                Webhook URL (dán vào cấu hình SePay)
              </label>
              <div className="flex items-center gap-2">
                <code className="flex-1 truncate rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-800">
                  {webhookUrl}
                </code>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(webhookUrl);
                    setCopiedWebhook(true);
                    setTimeout(() => setCopiedWebhook(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  {copiedWebhook ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedWebhook ? "Đã chép" : "Chép URL"}
                </button>
              </div>
            </div>

            <form action={sepayAction} className="space-y-3">
              <div>
                <label
                  htmlFor="sepayApiKey"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-gray-700"
                >
                  <KeyRound className="h-3.5 w-3.5 text-gray-400" />
                  SePay API Key (Header:{" "}
                  <code>Authorization: Apikey &lt;KEY&gt;</code>)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="sepayApiKey"
                    name="sepayApiKey"
                    type="text"
                    value={sepayApiKey}
                    onChange={(e) => setSepayApiKey(e.target.value)}
                    placeholder="Bấm Tạo mã ngẫu nhiên hoặc nhập API Key..."
                    className="min-w-[240px] flex-1 rounded-xl border border-gray-300 px-3.5 py-2 font-mono text-xs outline-none focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    disabled={isGeneratingKey}
                    onClick={() => {
                      startGenerateKey(async () => {
                        const res = await generateSepayApiKeyAction();
                        if (res.apiKey) setSepayApiKey(res.apiKey);
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isGeneratingKey ? "animate-spin" : ""}`}
                    />
                    Tạo mã ngẫu nhiên
                  </button>
                  <button
                    type="submit"
                    disabled={sepayPending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {sepayPending && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Lưu API Key
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
