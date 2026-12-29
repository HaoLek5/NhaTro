"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Building2,
  Calendar,
  FileSignature,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  Settings,
  Users,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { logoutAction } from "@/modules/auth/actions";
import { cn } from "@/lib/utils";
import { formatPeriodLabel, getCurrentPeriod } from "@/lib/format";

interface AppShellProps {
  user: {
    fullName: string;
    displayName: string | null;
    salutation: "anh" | "chi" | null;
    email: string;
  };
  greetingName: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/app/nha", label: "Quản lý nhà", icon: Building2 },
  { href: "/app/lich-hen", label: "Lịch hẹn", icon: Calendar },
  { href: "/app/su-co", label: "Sự cố", icon: Wrench },
  { href: "/app/nhac-zalo", label: "Nhắc Zalo", icon: MessageSquare },
  { href: "/app/hop-dong", label: "Hợp đồng", icon: FileSignature },
  { href: "/app/khach-thue", label: "Khách thuê", icon: Users },
  { href: "/app/hoa-don", label: "Hoá đơn", icon: Receipt },
  { href: "/app/thu-chi", label: "Thu chi", icon: Wallet },
  { href: "/app/bao-cao", label: "Báo cáo", icon: BarChart3 },
  { href: "/app/cai-dat", label: "Cài đặt", icon: Settings },
];

export function AppShell({ user, greetingName, children }: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const initial = (user.displayName || user.fullName || "N")
    .trim()
    .charAt(0)
    .toUpperCase();
  const currentPeriodLabel = formatPeriodLabel(getCurrentPeriod());

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-gray-900">
      {/* Topbar kiểu MONA House */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label="Mở menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 transition hover:bg-gray-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/app/nha" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-xs">
              <Building2 className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight text-gray-900">
              NhaTro
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:inline-flex">
            Kỳ {currentPeriodLabel}
          </span>

          {/* Menu tài khoản */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                {initial}
              </span>
              <span className="hidden max-w-[140px] truncate sm:inline">
                {greetingName}
              </span>
            </button>

            {accountOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setAccountOpen(false)}
                />
                <div className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-gray-100 px-3 py-2">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {user.fullName}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    href="/app/cai-dat"
                    onClick={() => setAccountOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <Settings className="h-4 w-4 text-gray-500" />
                    Cài đặt & VietQR
                  </Link>

                  <form action={logoutAction}>
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Đăng xuất
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-3.5rem)]">
        {/* Sidebar Desktop */}
        <aside className="hidden w-60 shrink-0 border-r border-gray-200 bg-white p-3 lg:block">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-emerald-50 font-semibold text-emerald-700"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-emerald-600" : "text-gray-400"
                    )}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Drawer Mobile */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-black/30"
              onClick={() => setDrawerOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-white p-4 shadow-xl">
              <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="flex items-center gap-2 font-bold text-gray-900">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
                    <Building2 className="h-4 w-4" />
                  </span>
                  NhaTro
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                        active
                          ? "bg-emerald-50 font-semibold text-emerald-700"
                          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4",
                          active ? "text-emerald-600" : "text-gray-400"
                        )}
                      />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Nội dung chính */}
        <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
