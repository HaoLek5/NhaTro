import { z } from "zod";

export const checkInSchema = z.object({
  roomId: z.string().uuid(),
  fullName: z.string().trim().min(2, "Vui lòng nhập tên khách thuê").max(150),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  cccdNumber: z.string().trim().max(20).optional().or(z.literal("")),
  tenantNote: z.string().trim().max(500).optional().or(z.literal("")),
  moveInDate: z.string().min(1, "Vui lòng chọn ngày vào ở"),
  contractEndDate: z.string().optional().or(z.literal("")),
  monthlyRent: z.coerce.number().min(0, "Tiền phòng không được âm"),
  depositAmount: z.coerce.number().min(0, "Tiền cọc không được âm"),
  occupantsCount: z.coerce.number().int().min(1, "Tối thiểu 1 người").max(20),
  motorbikeCount: z.coerce.number().int().min(0).max(20),
  initialElec: z.coerce.number().min(0).optional(),
  initialWater: z.coerce.number().min(0).optional(),
  internetOverride: z.string().optional().or(z.literal("")),
  trashOverride: z.string().optional().or(z.literal("")),
  serviceOverride: z.string().optional().or(z.literal("")),
});

export const updateLeaseSchema = z.object({
  leaseId: z.string().uuid(),
  fullName: z.string().trim().min(2, "Vui lòng nhập tên khách thuê").max(150),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  cccdNumber: z.string().trim().max(20).optional().or(z.literal("")),
  tenantNote: z.string().trim().max(500).optional().or(z.literal("")),
  contractEndDate: z.string().optional().or(z.literal("")),
  monthlyRent: z.coerce.number().min(0, "Tiền phòng không được âm"),
  depositAmount: z.coerce.number().min(0, "Tiền cọc không được âm"),
  occupantsCount: z.coerce.number().int().min(1).max(20),
  motorbikeCount: z.coerce.number().int().min(0).max(20),
  internetOverride: z.string().optional().or(z.literal("")),
  trashOverride: z.string().optional().or(z.literal("")),
  serviceOverride: z.string().optional().or(z.literal("")),
});

export const checkOutSchema = z.object({
  leaseId: z.string().uuid(),
  moveOutDate: z.string().min(1, "Vui lòng chọn ngày rời phòng"),
  mode: z.enum(["normal", "offset_deposit", "absconded"]).default("normal"),
  useDepositOnAbsconded: z.boolean().default(false),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});
