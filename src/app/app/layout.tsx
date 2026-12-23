import { redirect } from "next/navigation";
import { getGreetingName, requireUser } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  if (!user.onboardingCompleted) {
    redirect("/onboarding/profile");
  }

  const greetingName = getGreetingName(user);

  return (
    <AppShell user={user} greetingName={greetingName}>
      {children}
    </AppShell>
  );
}
