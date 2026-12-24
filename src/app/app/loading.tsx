import { Loader2 } from "lucide-react";

export default function AppLoading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-gray-500">
      <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
      <p className="text-sm font-medium">Đang tải dữ liệu...</p>
    </div>
  );
}
