import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên (ít nhất 2 ký tự)"),
  email: z.string().trim().email("Email không hợp lệ").toLowerCase(),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ").toLowerCase(),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export const onboardingProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên gọi để MONA xưng hô")
    .max(100),
  salutation: z.enum(["anh", "chi"], {
    message: "Vui lòng chọn cách xưng hô",
  }),
  fullName: z.string().trim().max(150).optional().or(z.literal("")),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1, "Vui lòng nhập tên gọi").max(100),
  salutation: z.enum(["anh", "chi"]),
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên đầy đủ").max(150),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
});

export const updateBankAccountSchema = z.object({
  bankCode: z.string().trim().min(2, "Vui lòng chọn ngân hàng").max(20),
  bankAccountNumber: z
    .string()
    .trim()
    .min(4, "Số tài khoản không hợp lệ")
    .max(50),
  bankAccountName: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập tên chủ tài khoản")
    .max(150),
});
