import type { Metadata } from "next";
import { Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Khách thuê",
};

export default function TenantsPage() {
  return (
    <div className="mx-auto max-w-5xl rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
        <Users className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-bold text-gray-900">Quản lý Khách thuê</h1>
      <p className="mt-1 text-sm text-gray-500">
        Phân hệ này sẽ được triển khai đầy đủ ở <strong>Chặng 2</strong>.
      </p>
    </div>
  );
}
