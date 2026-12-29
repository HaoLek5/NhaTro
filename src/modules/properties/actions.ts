"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { propertySchema } from "./schema";

export interface PropertyActionState {
  error?: string;
  success?: string;
}

function extractPropertyForm(formData: FormData) {
  const isSubleased = formData.get("isSubleased") === "on";
  return propertySchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address") ?? "",
    elecPrice: formData.get("elecPrice") ?? 0,
    waterMode: formData.get("waterMode") ?? "per_person",
    waterPrice: formData.get("waterPrice") ?? 0,
    internetFee: formData.get("internetFee") ?? 0,
    trashFee: formData.get("trashFee") ?? 0,
    serviceFee: formData.get("serviceFee") ?? 0,
    motorbikeFee: formData.get("motorbikeFee") ?? 0,
    dueDay: formData.get("dueDay") ?? 5,
    billingMode: formData.get("billingMode") ?? "advance_rent",
    isSubleased,
    masterLandlordRent: isSubleased
      ? (formData.get("masterLandlordRent") ?? 0)
      : 0,
    masterLandlordName: isSubleased
      ? (formData.get("masterLandlordName") ?? "")
      : "",
    masterLandlordPhone: isSubleased
      ? (formData.get("masterLandlordPhone") ?? "")
      : "",
    note: formData.get("note") ?? "",
  });
}

export async function createPropertyAction(
  _prevState: PropertyActionState,
  formData: FormData
): Promise<PropertyActionState> {
  const user = await requireUser();
  const parsed = extractPropertyForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const property = await prisma.property.create({
    data: {
      ownerId: user.id,
      name: parsed.data.name,
      address: parsed.data.address || null,
      elecPrice: parsed.data.elecPrice,
      waterMode: parsed.data.waterMode,
      waterPrice: parsed.data.waterPrice,
      internetFee: parsed.data.internetFee,
      trashFee: parsed.data.trashFee,
      serviceFee: parsed.data.serviceFee,
      motorbikeFee: parsed.data.motorbikeFee,
      dueDay: parsed.data.dueDay,
      billingMode: parsed.data.billingMode,
      isSubleased: parsed.data.isSubleased,
      masterLandlordRent: parsed.data.isSubleased
        ? parsed.data.masterLandlordRent
        : 0,
      masterLandlordName: parsed.data.isSubleased
        ? parsed.data.masterLandlordName || null
        : null,
      masterLandlordPhone: parsed.data.isSubleased
        ? parsed.data.masterLandlordPhone || null
        : null,
      note: parsed.data.note || null,
    },
  });

  revalidatePath("/app/nha");
  redirect(`/app/nha?property=${property.id}`);
}

export async function updatePropertyAction(
  propertyId: string,
  _prevState: PropertyActionState,
  formData: FormData
): Promise<PropertyActionState> {
  const user = await requireUser();
  const parsed = extractPropertyForm(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const existing = await prisma.property.findFirst({
    where: { id: propertyId, ownerId: user.id, deletedAt: null },
  });

  if (!existing) {
    return { error: "Không tìm thấy nhà trọ hoặc bạn không có quyền sửa." };
  }

  await prisma.property.update({
    where: { id: propertyId },
    data: {
      name: parsed.data.name,
      address: parsed.data.address || null,
      elecPrice: parsed.data.elecPrice,
      waterMode: parsed.data.waterMode,
      waterPrice: parsed.data.waterPrice,
      internetFee: parsed.data.internetFee,
      trashFee: parsed.data.trashFee,
      serviceFee: parsed.data.serviceFee,
      motorbikeFee: parsed.data.motorbikeFee,
      dueDay: parsed.data.dueDay,
      billingMode: parsed.data.billingMode,
      isSubleased: parsed.data.isSubleased,
      masterLandlordRent: parsed.data.isSubleased
        ? parsed.data.masterLandlordRent
        : 0,
      masterLandlordName: parsed.data.isSubleased
        ? parsed.data.masterLandlordName || null
        : null,
      masterLandlordPhone: parsed.data.isSubleased
        ? parsed.data.masterLandlordPhone || null
        : null,
      note: parsed.data.note || null,
    },
  });

  revalidatePath("/app/nha");
  revalidatePath("/app/bao-cao");
  revalidatePath(`/app/nha/${propertyId}/sua`);
  return { success: "Đã lưu thay đổi thông tin nhà trọ." };
}

export async function deletePropertyAction(propertyId: string) {
  const user = await requireUser();

  const existing = await prisma.property.findFirst({
    where: { id: propertyId, ownerId: user.id, deletedAt: null },
    include: {
      rooms: {
        where: { deletedAt: null, status: "occupied" },
        select: { id: true },
      },
    },
  });

  if (!existing) {
    return { error: "Không tìm thấy nhà trọ." };
  }

  if (existing.rooms.length > 0) {
    return {
      error: "Không thể xoá nhà đang có phòng có khách ở. Vui lòng cho khách rời phòng trước.",
    };
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.room.updateMany({
      where: { propertyId, deletedAt: null },
      data: { deletedAt: now },
    }),
    prisma.property.update({
      where: { id: propertyId },
      data: { deletedAt: now },
    }),
  ]);

  revalidatePath("/app/nha");
  redirect("/app/nha");
}
