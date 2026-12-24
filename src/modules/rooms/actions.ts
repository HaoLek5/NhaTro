"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  bulkCreateRoomsSchema,
  createRoomSchema,
  updateRoomSchema,
} from "./schema";

export interface RoomActionResult {
  error?: string;
  success?: string;
}

export async function createRoomAction(
  formData: FormData
): Promise<RoomActionResult> {
  const user = await requireUser();
  const parsed = createRoomSchema.safeParse({
    propertyId: formData.get("propertyId"),
    code: formData.get("code"),
    floor: formData.get("floor") ?? 1,
    baseRent: formData.get("baseRent") ?? 0,
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const property = await prisma.property.findFirst({
    where: { id: parsed.data.propertyId, ownerId: user.id, deletedAt: null },
  });

  if (!property) {
    return { error: "Không tìm thấy nhà trọ." };
  }

  const duplicate = await prisma.room.findFirst({
    where: {
      propertyId: property.id,
      code: parsed.data.code,
      deletedAt: null,
    },
  });

  if (duplicate) {
    return { error: `Phòng "${parsed.data.code}" đã tồn tại trong nhà này.` };
  }

  await prisma.room.create({
    data: {
      propertyId: property.id,
      code: parsed.data.code,
      floor: parsed.data.floor,
      baseRent: parsed.data.baseRent,
      note: parsed.data.note || null,
      status: "vacant",
    },
  });

  revalidatePath("/app/nha");
  return { success: `Đã thêm phòng ${parsed.data.code}.` };
}

export async function bulkCreateRoomsAction(
  formData: FormData
): Promise<RoomActionResult> {
  const user = await requireUser();
  const parsed = bulkCreateRoomsSchema.safeParse({
    propertyId: formData.get("propertyId"),
    startFloor: formData.get("startFloor") ?? 1,
    floorCount: formData.get("floorCount") ?? 1,
    roomsPerFloor: formData.get("roomsPerFloor") ?? 4,
    prefix: formData.get("prefix") ?? "",
    baseRent: formData.get("baseRent") ?? 3000000,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const property = await prisma.property.findFirst({
    where: { id: parsed.data.propertyId, ownerId: user.id, deletedAt: null },
  });

  if (!property) {
    return { error: "Không tìm thấy nhà trọ." };
  }

  const existingRooms = await prisma.room.findMany({
    where: { propertyId: property.id, deletedAt: null },
    select: { code: true },
  });
  const existingCodes = new Set(existingRooms.map((r) => r.code.toLowerCase()));

  const toCreate: {
    propertyId: string;
    code: string;
    floor: number;
    baseRent: number;
    status: "vacant";
  }[] = [];

  for (
    let f = parsed.data.startFloor;
    f < parsed.data.startFloor + parsed.data.floorCount;
    f++
  ) {
    for (let i = 1; i <= parsed.data.roomsPerFloor; i++) {
      const numStr = String(i).padStart(2, "0");
      const code = `${parsed.data.prefix || ""}${f}${numStr}`;
      if (!existingCodes.has(code.toLowerCase())) {
        existingCodes.add(code.toLowerCase());
        toCreate.push({
          propertyId: property.id,
          code,
          floor: f,
          baseRent: parsed.data.baseRent,
          status: "vacant",
        });
      }
    }
  }

  if (toCreate.length === 0) {
    return { error: "Tất cả các mã phòng sinh ra đều đã tồn tại." };
  }

  await prisma.room.createMany({ data: toCreate });

  revalidatePath("/app/nha");
  return { success: `Đã tạo nhanh ${toCreate.length} phòng mới.` };
}

export async function updateRoomAction(
  formData: FormData
): Promise<RoomActionResult> {
  const user = await requireUser();
  const parsed = updateRoomSchema.safeParse({
    roomId: formData.get("roomId"),
    code: formData.get("code"),
    floor: formData.get("floor") ?? 1,
    baseRent: formData.get("baseRent") ?? 0,
    status: formData.get("status") || undefined,
    initialElec: formData.get("initialElec") ?? 0,
    initialWater: formData.get("initialWater") ?? 0,
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const room = await prisma.room.findFirst({
    where: {
      id: parsed.data.roomId,
      deletedAt: null,
      property: { ownerId: user.id, deletedAt: null },
    },
  });

  if (!room) {
    return { error: "Không tìm thấy phòng." };
  }

  const duplicate = await prisma.room.findFirst({
    where: {
      propertyId: room.propertyId,
      code: parsed.data.code,
      deletedAt: null,
      id: { not: room.id },
    },
  });

  if (duplicate) {
    return { error: `Mã phòng "${parsed.data.code}" đã tồn tại.` };
  }

  const nextStatus =
    room.status === "occupied"
      ? "occupied"
      : parsed.data.status && parsed.data.status !== "occupied"
        ? parsed.data.status
        : room.status;

  await prisma.room.update({
    where: { id: room.id },
    data: {
      code: parsed.data.code,
      floor: parsed.data.floor,
      baseRent: parsed.data.baseRent,
      status: nextStatus,
      initialElec: parsed.data.initialElec,
      initialWater: parsed.data.initialWater,
      note: parsed.data.note || null,
    },
  });

  revalidatePath("/app/nha");
  return { success: "Đã cập nhật thông tin phòng." };
}

export async function deleteRoomAction(
  roomId: string
): Promise<RoomActionResult> {
  const user = await requireUser();

  const room = await prisma.room.findFirst({
    where: {
      id: roomId,
      deletedAt: null,
      property: { ownerId: user.id, deletedAt: null },
    },
  });

  if (!room) {
    return { error: "Không tìm thấy phòng." };
  }

  if (room.status === "occupied") {
    return {
      error: "Không thể xoá phòng đang có khách ở. Vui lòng cho khách rời phòng trước.",
    };
  }

  await prisma.room.update({
    where: { id: room.id },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/app/nha");
  return { success: `Đã xoá phòng ${room.code}.` };
}
