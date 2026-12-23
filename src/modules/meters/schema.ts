import { z } from "zod";

export const meterRowSchema = z
  .object({
    roomId: z.string().uuid(),
    elecOld: z.coerce.number().min(0, "Chỉ số điện cũ không hợp lệ"),
    elecNew: z.coerce.number().min(0, "Chỉ số điện mới không hợp lệ"),
    waterOld: z.coerce.number().min(0, "Chỉ số nước cũ không hợp lệ"),
    waterNew: z.coerce.number().min(0, "Chỉ số nước mới không hợp lệ"),
  })
  .refine((row) => row.elecNew >= row.elecOld, {
    message: "Số điện mới phải lớn hơn hoặc bằng số điện cũ",
  })
  .refine((row) => row.waterNew >= row.waterOld, {
    message: "Số nước mới phải lớn hơn hoặc bằng số nước cũ",
  });

export const saveBatchMetersSchema = z.object({
  propertyId: z.string().uuid(),
  period: z.string().regex(/^\d{4}-\d{2}$/, "Kỳ không hợp lệ (YYYY-MM)"),
  rows: z.array(meterRowSchema).min(1),
  autoGenerateInvoices: z.boolean().default(false),
});
