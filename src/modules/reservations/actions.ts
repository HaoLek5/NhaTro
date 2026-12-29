"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export interface ReservationActionResult {
  error?: string;
  success?: string;
}

const createReservationSchema = z.object({
  roomId: z.string().uuid(),
  bookerName: z.string().trim().min(2, "Vui lòng nhập tên người cọc").max(150),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  depositAmount: z.coerce.number().min(0, "Tiền cọc không được âm"),
  receivedDate: z.string().min(1, "Vui lòng chọn ngày nhận cọc"),
  expectedMoveInDate: z.string().min(1, "Vui lòng chọn ngày hẹn vào ở"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function createReservationAction(
  formData: FormData
): Promise<ReservationActionResult> {
  const user = await requireUser();
  const parsed = createReservationSchema.safeParse({
    roomId: formData.get("roomId"),
    bookerName: formData.get("bookerName"),
    phone: formData.get("phone") ?? "",
    depositAmount: formData.get("depositAmount") ?? 0,
    receivedDate: formData.get("receivedDate"),
    expectedMoveInDate: formData.get("expectedMoveInDate"),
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

  if (!room) return { error: "Không tìm thấy phòng." };
  if (room.status === "occupied") {
    return { error: "Phòng đang có khách thuê, không thể đặt cọc giữ chỗ." };
  }

  await prisma.$transaction([
    prisma.roomReservation.updateMany({
      where: { roomId: room.id, status: "active" },
      data: { status: "cancelled" },
    }),
    prisma.roomReservation.create({
      data: {
        ownerId: user.id,
        roomId: room.id,
        bookerName: parsed.data.bookerName,
        phone: parsed.data.phone || null,
        depositAmount: parsed.data.depositAmount,
        receivedDate: new Date(parsed.data.receivedDate),
        expectedMoveInDate: new Date(parsed.data.expectedMoveInDate),
        note: parsed.data.note || null,
        status: "active",
      },
    }),
  ]);

  revalidatePath("/app/nha");
  return { success: `Đã ghi nhận giữ chỗ phòng ${room.code}.` };
}

export async function cancelReservationAction(
  reservationId: string
): Promise<ReservationActionResult> {
  const user = await requireUser();
  const existing = await prisma.roomReservation.findFirst({
    where: { id: reservationId, ownerId: user.id, status: "active" },
  });
  if (!existing) return { error: "Không tìm thấy phiếu giữ chỗ." };

  await prisma.roomReservation.update({
    where: { id: existing.id },
    data: { status: "cancelled" },
  });

  revalidatePath("/app/nha");
  return { success: "Đã huỷ giữ chỗ phòng." };
}
