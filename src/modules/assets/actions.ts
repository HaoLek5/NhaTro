"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export interface AssetActionResult {
  error?: string;
  success?: string;
}

const saveAssetsSchema = z.object({
  roomId: z.string().uuid(),
  items: z.array(
    z.object({
      name: z.string().trim().min(1, "Tên tài sản không được trống").max(120),
      quantity: z.coerce.number().int().min(1).max(99),
      condition: z.string().trim().min(1).max(100),
    })
  ),
});

export async function saveRoomAssetsAction(payload: {
  roomId: string;
  items: { name: string; quantity: number; condition: string }[];
}): Promise<AssetActionResult> {
  const user = await requireUser();
  const parsed = saveAssetsSchema.safeParse(payload);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const room = await prisma.room.findFirst({
    where: {
      id: parsed.data.roomId,
      deletedAt: null,
      property: { ownerId: user.id, deletedAt: null },
    },
    select: { id: true, code: true },
  });

  if (!room) return { error: "Không tìm thấy phòng." };

  await prisma.$transaction([
    prisma.roomAsset.deleteMany({ where: { roomId: room.id } }),
    ...(parsed.data.items.length > 0
      ? [
          prisma.roomAsset.createMany({
            data: parsed.data.items.map((item) => ({
              roomId: room.id,
              name: item.name,
              quantity: item.quantity,
              condition: item.condition,
            })),
          }),
        ]
      : []),
  ]);

  revalidatePath("/app/nha");
  return {
    success: `Đã lưu ${parsed.data.items.length} tài sản cho phòng ${room.code}.`,
  };
}
