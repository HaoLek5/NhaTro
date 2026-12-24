"use server";

import bcrypt from "bcryptjs";
import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { clearSession, createSession, requireUser } from "@/lib/auth";
import { normalizeAccountName } from "@/lib/vietqr";
import {
  loginSchema,
  onboardingProfileSchema,
  registerSchema,
  updateBankAccountSchema,
  updateProfileSchema,
} from "./schema";

export interface ActionState {
  error?: string;
  success?: string;
}

export async function registerAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { fullName, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Email này đã được đăng ký. Vui lòng đăng nhập." };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const shortName = fullName.split(/\s+/).pop() || fullName;

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName,
      displayName: shortName,
      onboardingCompleted: false,
    },
  });

  await createSession(user.id);
  redirect("/onboarding/profile");
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    return { error: "Email hoặc mật khẩu chưa đúng." };
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return { error: "Email hoặc mật khẩu chưa đúng." };
  }

  await createSession(user.id);

  if (!user.onboardingCompleted) {
    redirect("/onboarding/profile");
  }
  redirect("/app/nha");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

export async function saveOnboardingProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = onboardingProfileSchema.safeParse({
    displayName: formData.get("displayName"),
    salutation: formData.get("salutation"),
    fullName: formData.get("fullName"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { displayName, salutation, fullName } = parsed.data;

  await prisma.user.update({
    where: { id: user.id },
    data: {
      displayName,
      salutation,
      fullName: fullName && fullName.length > 0 ? fullName : user.fullName,
      onboardingCompleted: true,
    },
  });

  revalidatePath("/app");
  redirect("/app/nha");
}

export async function updateOwnerProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = updateProfileSchema.safeParse({
    displayName: formData.get("displayName"),
    salutation: formData.get("salutation"),
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      displayName: parsed.data.displayName,
      salutation: parsed.data.salutation,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone || null,
    },
  });

  revalidatePath("/app/cai-dat");
  revalidatePath("/app");
  return { success: "Đã lưu thông tin chủ nhà." };
}

export async function updateBankAccountAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = updateBankAccountSchema.safeParse({
    bankCode: formData.get("bankCode"),
    bankAccountNumber: formData.get("bankAccountNumber"),
    bankAccountName: formData.get("bankAccountName"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      bankCode: parsed.data.bankCode,
      bankAccountNumber: parsed.data.bankAccountNumber.replace(/\s+/g, ""),
      bankAccountName: normalizeAccountName(parsed.data.bankAccountName),
    },
  });

  revalidatePath("/app/cai-dat");
  return { success: "Đã lưu tài khoản ngân hàng nhận VietQR." };
}

export async function generateSepayApiKeyAction(): Promise<{
  apiKey?: string;
  success?: string;
  error?: string;
}> {
  const user = await requireUser();
  const apiKey = `nha_${crypto.randomBytes(18).toString("hex")}`;

  await prisma.user.update({
    where: { id: user.id },
    data: { sepayApiKey: apiKey },
  });

  revalidatePath("/app/cai-dat");
  return {
    apiKey,
    success: "Đã tạo mã bí mật SePay Webhook mới.",
  };
}

export async function saveSepayApiKeyAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser();
  const rawKey = String(formData.get("sepayApiKey") ?? "").trim();

  if (rawKey.length > 0 && rawKey.length < 12) {
    return { error: "API Key cần tối thiểu 12 ký tự (hoặc để trống để tắt)." };
  }

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { sepayApiKey: rawKey || null },
    });
  } catch {
    return { error: "Mã API Key này đã được sử dụng. Vui lòng tạo mã khác." };
  }

  revalidatePath("/app/cai-dat");
  return {
    success: rawKey
      ? "Đã lưu cấu hình SePay Webhook."
      : "Đã tắt cấu hình SePay Webhook.",
  };
}
