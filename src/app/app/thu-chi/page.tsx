import type { Metadata } from "next";
import { Wallet } from "lucide-react";

export const metadata: Metadata = {
  title: "Thu chi",
};

export default function CashbookPage() {
  return (
    <div className="mx-auto max-w-5xl rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
        <Wallet className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-bold text-gray-900">Sổ Thu chi</h1>
      <p className="mt-1 text-sm text-gray-500">
        Phân hệ ghi nhận phiếu thu và khoản chi vận hành sẽ được triển khai ở{" "}
        <strong>Chặng 4</strong>.
      </p>
    </div>
  );
}
