import { z } from "zod";

const nonNegativeNumber = z.coerce
  .number({ message: "Vui lòng nhập số hợp lệ" })
  .min(0, "Giá trị không được âm");

export const propertySchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên nhà trọ").max(150),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  elecPrice: nonNegativeNumber,
  waterMode: z.enum(["fixed", "per_person", "per_m3"]),
  waterPrice: nonNegativeNumber,
  internetFee: nonNegativeNumber,
  trashFee: nonNegativeNumber,
  serviceFee: nonNegativeNumber,
  motorbikeFee: nonNegativeNumber,
  dueDay: z.coerce.number().int().min(0).max(28),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
});

export type PropertyInput = z.infer<typeof propertySchema>;
