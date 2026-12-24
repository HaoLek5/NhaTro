import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { SettingsTabs } from "@/modules/auth/components/SettingsTabs";

export const metadata: Metadata = {
  title: "Cài đặt",
};

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <SettingsTabs
      user={user}
      appUrl={process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}
    />
  );
}
