import { z } from "zod";

export const createRoomSchema = z.object({
  propertyId: z.string().uuid(),
  code: z.string().trim().min(1, "Vui lòng nhập mã phòng").max(50),
  floor: z.coerce.number().int().min(0, "Tầng không hợp lệ").max(99),
  baseRent: z.coerce.number().min(0, "Tiền phòng không được âm"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export const bulkCreateRoomsSchema = z.object({
  propertyId: z.string().uuid(),
  startFloor: z.coerce.number().int().min(1).max(50),
  floorCount: z.coerce.number().int().min(1).max(30),
  roomsPerFloor: z.coerce.number().int().min(1).max(50),
  prefix: z.string().trim().max(10).optional().or(z.literal("")),
  baseRent: z.coerce.number().min(0, "Tiền phòng không được âm"),
});

export const updateRoomSchema = z.object({
  roomId: z.string().uuid(),
  code: z.string().trim().min(1, "Vui lòng nhập mã phòng").max(50),
  floor: z.coerce.number().int().min(0).max(99),
  baseRent: z.coerce.number().min(0, "Tiền phòng không được âm"),
  status: z.enum(["vacant", "occupied", "maintenance"]).optional(),
  initialElec: z.coerce.number().min(0).default(0),
  initialWater: z.coerce.number().min(0).default(0),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});
