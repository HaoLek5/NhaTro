import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session";

export async function createSession(userId: string) {
  const token = await signSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const verified = await verifySessionToken(token);
  return verified?.userId ?? null;
}

export async function getCurrentUser() {
  const userId = await getSessionUserId();
  if (!userId) return null;

  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      displayName: true,
      salutation: true,
      phone: true,
      bankCode: true,
      bankAccountNumber: true,
      bankAccountName: true,
      sepayApiKey: true,
      onboardingCompleted: true,
      createdAt: true,
    },
  });
}

export async function requireUser() {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      displayName: true,
      salutation: true,
      phone: true,
      bankCode: true,
      bankAccountNumber: true,
      bankAccountName: true,
      sepayApiKey: true,
      onboardingCompleted: true,
      createdAt: true,
    },
  });

  if (!user) {
    redirect("/api/auth/clear-session");
  }
  return user;
}

export function getSalutationLabel(
  salutation: "anh" | "chi" | null | undefined
): string {
  if (salutation === "anh") return "Anh";
  if (salutation === "chi") return "Chị";
  return "";
}

export function getGreetingName(user: {
  displayName?: string | null;
  fullName: string;
  salutation?: "anh" | "chi" | null;
}): string {
  const shortName = user.displayName?.trim() || user.fullName.trim();
  const prefix = getSalutationLabel(user.salutation);
  return prefix ? `${prefix} ${shortName}` : shortName;
}
