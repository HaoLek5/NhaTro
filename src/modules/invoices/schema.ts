import { z } from "zod";

export const generateSingleInvoiceSchema = z.object({
  roomId: z.string().uuid(),
  period: z.string().regex(/^\d{4}-\d{2}$/, "Kỳ không hợp lệ"),
});

export const invoiceItemInputSchema = z.object({
  id: z.string().uuid().optional(),
  itemType: z.enum(["rent", "elec", "water", "service", "parking", "surcharge"]),
  label: z.string().trim().min(1, "Vui lòng nhập tên khoản thu").max(200),
  quantity: z.coerce.number().min(0),
  unitPrice: z.coerce.number(),
});

export const updateInvoiceItemsSchema = z.object({
  invoiceId: z.string().uuid(),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
  items: z.array(invoiceItemInputSchema).min(1, "Hoá đơn phải có ít nhất 1 khoản thu"),
});
