"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export interface ListingActionResult {
  error?: string;
  success?: string;
  slug?: string;
}

const upsertListingSchema = z.object({
  roomId: z.string().uuid(),
  slug: z
    .string()
    .trim()
    .min(3, "Đường dẫn tối thiểu 3 ký tự")
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Đường dẫn chỉ gồm chữ thường, số và dấu gạch ngang"),
  isPublished: z.boolean(),
  areaM2: z.coerce.number().min(0).optional(),
  maxOccupants: z.coerce.number().int().min(1).max(20).default(2),
  depositAmount: z.coerce.number().min(0).default(0),
  availableFrom: z.string().optional().or(z.literal("")),
  amenities: z.array(z.string()),
  mapsUrl: z.string().trim().max(500).optional().or(z.literal("")),
  contactPhone: z.string().trim().max(20).optional().or(z.literal("")),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
});

export async function upsertPublicListingAction(payload: {
  roomId: string;
  slug: string;
  isPublished: boolean;
  areaM2?: number;
  maxOccupants: number;
  depositAmount: number;
  availableFrom?: string;
  amenities: string[];
  mapsUrl?: string;
  contactPhone?: string;
  description?: string;
}): Promise<ListingActionResult> {
  const user = await requireUser();
  const parsed = upsertListingSchema.safeParse({
    ...payload,
    slug: payload.slug.toLowerCase().trim(),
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

  const slugTaken = await prisma.publicListing.findFirst({
    where: {
      slug: parsed.data.slug,
      roomId: { not: room.id },
    },
    select: { id: true },
  });
  if (slugTaken) {
    return { error: "Đường dẫn (slug) này đã được dùng cho phòng khác." };
  }

  await prisma.publicListing.upsert({
    where: { roomId: room.id },
    update: {
      slug: parsed.data.slug,
      isPublished: parsed.data.isPublished,
      areaM2: parsed.data.areaM2 || null,
      maxOccupants: parsed.data.maxOccupants,
      depositAmount: parsed.data.depositAmount,
      availableFrom: parsed.data.availableFrom
        ? new Date(parsed.data.availableFrom)
        : null,
      amenities: parsed.data.amenities,
      mapsUrl: parsed.data.mapsUrl || null,
      contactPhone: parsed.data.contactPhone || null,
      description: parsed.data.description || null,
    },
    create: {
      ownerId: user.id,
      roomId: room.id,
      slug: parsed.data.slug,
      isPublished: parsed.data.isPublished,
      areaM2: parsed.data.areaM2 || null,
      maxOccupants: parsed.data.maxOccupants,
      depositAmount: parsed.data.depositAmount,
      availableFrom: parsed.data.availableFrom
        ? new Date(parsed.data.availableFrom)
        : null,
      amenities: parsed.data.amenities,
      mapsUrl: parsed.data.mapsUrl || null,
      contactPhone: parsed.data.contactPhone || null,
      description: parsed.data.description || null,
    },
  });

  revalidatePath(`/app/phong/${room.id}/cho-thue`);
  revalidatePath(`/cho-thue/${parsed.data.slug}`);
  return {
    success: parsed.data.isPublished
      ? "Đã lưu & bật công khai trang cho thuê!"
      : "Đã lưu tin đăng (đang ở chế độ tắt công khai).",
    slug: parsed.data.slug,
  };
}

const bookViewingSchema = z.object({
  slug: z.string().min(2),
  visitorName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(150),
  visitorPhone: z.string().trim().min(8, "Vui lòng nhập SĐT hợp lệ").max(20),
  scheduledAt: z.string().min(1, "Vui lòng chọn thời gian xem phòng"),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export async function createViewingAppointmentAction(
  formData: FormData
): Promise<ListingActionResult> {
  const parsed = bookViewingSchema.safeParse({
    slug: formData.get("slug"),
    visitorName: formData.get("visitorName"),
    visitorPhone: formData.get("visitorPhone"),
    scheduledAt: formData.get("scheduledAt"),
    note: formData.get("note") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const listing = await prisma.publicListing.findFirst({
    where: { slug: parsed.data.slug, isPublished: true },
    include: { room: { select: { propertyId: true } } },
  });

  if (!listing) {
    return { error: "Tin đăng không tồn tại hoặc đã đóng." };
  }

  await prisma.viewingAppointment.create({
    data: {
      ownerId: listing.ownerId,
      propertyId: listing.room.propertyId,
      roomId: listing.roomId,
      visitorName: parsed.data.visitorName,
      visitorPhone: parsed.data.visitorPhone,
      scheduledAt: new Date(parsed.data.scheduledAt),
      note: parsed.data.note || null,
      status: "pending",
    },
  });

  revalidatePath("/app/lich-hen");
  return {
    success:
      "Đã gửi lịch hẹn xem phòng thành công! Chủ nhà sẽ liên hệ xác nhận sớm.",
  };
}

export async function updateAppointmentStatusAction(
  appointmentId: string,
  status: "confirmed" | "completed" | "cancelled"
): Promise<ListingActionResult> {
  const user = await requireUser();
  const existing = await prisma.viewingAppointment.findFirst({
    where: { id: appointmentId, ownerId: user.id },
    select: { id: true },
  });
  if (!existing) return { error: "Không tìm thấy lịch hẹn." };

  await prisma.viewingAppointment.update({
    where: { id: existing.id },
    data: { status },
  });

  revalidatePath("/app/lich-hen");
  return { success: "Đã cập nhật trạng thái lịch hẹn." };
}
