import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { OnboardingProfileForm } from "@/modules/auth/components/OnboardingProfileForm";

export const metadata: Metadata = {
  title: "Anh/chị xưng hô thế nào?",
};

export default async function OnboardingProfilePage() {
  const user = await requireUser();

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <OnboardingProfileForm
        defaultDisplayName={user.displayName ?? ""}
        defaultFullName={user.fullName}
        defaultSalutation={user.salutation ?? "anh"}
      />
    </main>
  );
}
