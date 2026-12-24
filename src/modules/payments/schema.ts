import { z } from "zod";

export const recordPaymentSchema = z.object({
  invoiceId: z.string().uuid("Hoá đơn không hợp lệ"),
  amount: z.coerce.number().positive("Số tiền thu phải lớn hơn 0"),
  paidAt: z.string().optional().or(z.literal("")),
  method: z.enum(["cash", "bank_transfer", "qr", "other"]).default("bank_transfer"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});
