import { z } from "zod";

export const createExpenseSchema = z.object({
  description: z.string().trim().min(2, "Vui lòng nhập nội dung chi").max(255),
  amount: z.coerce.number().positive("Số tiền chi phải lớn hơn 0"),
  expenseDate: z.string().min(1, "Vui lòng chọn ngày chi"),
  propertyId: z.string().uuid().optional().or(z.literal("")),
});
