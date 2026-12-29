"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { checkInSchema, checkOutSchema, updateLeaseSchema } from "./schema";

export interface LeaseActionResult {
  error?: string;
  success?: string;
}

function parseServiceOverrides(data: {
  internetOverride?: string;
  trashOverride?: string;
  serviceOverride?: string;
}): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput {
  const overrides: Record<string, number> = {};

  if (data.internetOverride !== undefined && data.internetOverride !== "") {
    const val = Number(data.internetOverride);
    if (!Number.isNaN(val) && val >= 0) overrides.internetFee = val;
  }
  if (data.trashOverride !== undefined && data.trashOverride !== "") {
    const val = Number(data.trashOverride);
    if (!Number.isNaN(val) && val >= 0) overrides.trashFee = val;
  }
  if (data.serviceOverride !== undefined && data.serviceOverride !== "") {
    const val = Number(data.serviceOverride);
    if (!Number.isNaN(val) && val >= 0) overrides.serviceFee = val;
  }

  return Object.keys(overrides).length > 0 ? overrides : Prisma.JsonNull;
}

export async function checkInTenantAction(
  formData: FormData
): Promise<LeaseActionResult> {
  const user = await requireUser();
  const parsed = checkInSchema.safeParse({
    roomId: formData.get("roomId"),
    fullName: formData.get("fullName"),
    phone: formData.get("phone") ?? "",
    cccdNumber: formData.get("cccdNumber") ?? "",
    tenantNote: formData.get("tenantNote") ?? "",
    moveInDate: formData.get("moveInDate"),
    contractEndDate: formData.get("contractEndDate") ?? "",
    monthlyRent: formData.get("monthlyRent") ?? 0,
    depositAmount: formData.get("depositAmount") ?? 0,
    occupantsCount: formData.get("occupantsCount") ?? 1,
    motorbikeCount: formData.get("motorbikeCount") ?? 0,
    initialElec:
      formData.get("initialElec") !== null && formData.get("initialElec") !== ""
        ? formData.get("initialElec")
        : undefined,
    initialWater:
      formData.get("initialWater") !== null &&
      formData.get("initialWater") !== ""
        ? formData.get("initialWater")
        : undefined,
    internetOverride: formData.get("internetOverride") ?? "",
    trashOverride: formData.get("trashOverride") ?? "",
    serviceOverride: formData.get("serviceOverride") ?? "",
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

  if (room.status === "occupied") {
    return { error: "Phòng này hiện đang có khách thuê." };
  }

  const serviceOverrides = parseServiceOverrides(parsed.data);

  await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        ownerId: user.id,
        fullName: parsed.data.fullName,
        phone: parsed.data.phone || null,
        cccdNumber: parsed.data.cccdNumber || null,
        note: parsed.data.tenantNote || null,
      },
    });

    await tx.lease.create({
      data: {
        roomId: room.id,
        tenantId: tenant.id,
        moveInDate: new Date(parsed.data.moveInDate),
        contractEndDate: parsed.data.contractEndDate
          ? new Date(parsed.data.contractEndDate)
          : null,
        monthlyRent: parsed.data.monthlyRent,
        depositAmount: parsed.data.depositAmount,
        occupantsCount: parsed.data.occupantsCount,
        motorbikeCount: parsed.data.motorbikeCount,
        serviceOverrides,
        status: "active",
      },
    });

    await tx.room.update({
      where: { id: room.id },
      data: {
        status: "occupied",
        ...(parsed.data.initialElec !== undefined
          ? { initialElec: parsed.data.initialElec }
          : {}),
        ...(parsed.data.initialWater !== undefined
          ? { initialWater: parsed.data.initialWater }
          : {}),
      },
    });

    await tx.roomReservation.updateMany({
      where: { roomId: room.id, status: "active" },
      data: { status: "converted" },
    });
  });

  revalidatePath("/app/nha");
  revalidatePath("/app/khach-thue");
  return { success: `Đã nhận khách ${parsed.data.fullName} vào phòng ${room.code}.` };
}

export async function updateLeaseAction(
  formData: FormData
): Promise<LeaseActionResult> {
  const user = await requireUser();
  const parsed = updateLeaseSchema.safeParse({
    leaseId: formData.get("leaseId"),
    fullName: formData.get("fullName"),
    phone: formData.get("phone") ?? "",
    cccdNumber: formData.get("cccdNumber") ?? "",
    tenantNote: formData.get("tenantNote") ?? "",
    contractEndDate: formData.get("contractEndDate") ?? "",
    monthlyRent: formData.get("monthlyRent") ?? 0,
    depositAmount: formData.get("depositAmount") ?? 0,
    occupantsCount: formData.get("occupantsCount") ?? 1,
    motorbikeCount: formData.get("motorbikeCount") ?? 0,
    initialElec:
      formData.get("initialElec") !== null && formData.get("initialElec") !== ""
        ? formData.get("initialElec")
        : undefined,
    initialWater:
      formData.get("initialWater") !== null &&
      formData.get("initialWater") !== ""
        ? formData.get("initialWater")
        : undefined,
    internetOverride: formData.get("internetOverride") ?? "",
    trashOverride: formData.get("trashOverride") ?? "",
    serviceOverride: formData.get("serviceOverride") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const lease = await prisma.lease.findFirst({
    where: {
      id: parsed.data.leaseId,
      status: "active",
      room: { property: { ownerId: user.id, deletedAt: null } },
    },
  });

  if (!lease) {
    return { error: "Không tìm thấy phiên thuê đang hoạt động." };
  }

  const serviceOverrides = parseServiceOverrides(parsed.data);

  await prisma.$transaction([
    prisma.tenant.update({
      where: { id: lease.tenantId },
      data: {
        fullName: parsed.data.fullName,
        phone: parsed.data.phone || null,
        cccdNumber: parsed.data.cccdNumber || null,
        note: parsed.data.tenantNote || null,
      },
    }),
    prisma.lease.update({
      where: { id: lease.id },
      data: {
        contractEndDate: parsed.data.contractEndDate
          ? new Date(parsed.data.contractEndDate)
          : null,
        monthlyRent: parsed.data.monthlyRent,
        depositAmount: parsed.data.depositAmount,
        occupantsCount: parsed.data.occupantsCount,
        motorbikeCount: parsed.data.motorbikeCount,
        serviceOverrides,
      },
    }),
  ]);

  revalidatePath("/app/nha");
  revalidatePath("/app/khach-thue");
  return { success: "Đã cập nhật thông tin khách & phiên thuê." };
}

export async function checkOutTenantAction(
  formData: FormData
): Promise<LeaseActionResult> {
  const user = await requireUser();
  const parsed = checkOutSchema.safeParse({
    leaseId: formData.get("leaseId"),
    moveOutDate: formData.get("moveOutDate"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const lease = await prisma.lease.findFirst({
    where: {
      id: parsed.data.leaseId,
      status: "active",
      room: { property: { ownerId: user.id, deletedAt: null } },
    },
    include: { room: true, tenant: true },
  });

  if (!lease) {
    return { error: "Không tìm thấy phiên thuê." };
  }

  await prisma.$transaction([
    prisma.lease.update({
      where: { id: lease.id },
      data: {
        status: "moved_out",
        moveOutDate: new Date(parsed.data.moveOutDate),
      },
    }),
    prisma.room.update({
      where: { id: lease.roomId },
      data: { status: "vacant" },
    }),
  ]);

  revalidatePath("/app/nha");
  revalidatePath("/app/khach-thue");
  return {
    success: `Đã hoàn tất trả phòng ${lease.room.code} (${lease.tenant.fullName}).`,
  };
}

export async function transferRoomAction(
  formData: FormData
): Promise<LeaseActionResult> {
  const user = await requireUser();
  const leaseId = String(formData.get("leaseId") ?? "");
  const targetRoomId = String(formData.get("targetRoomId") ?? "");
  const transferDateStr = String(formData.get("transferDate") ?? "");
  const newMonthlyRent = Number(formData.get("monthlyRent") ?? 0);

  if (!leaseId || !targetRoomId || !transferDateStr) {
    return { error: "Vui lòng chọn phòng đích và ngày chuyển phòng." };
  }

  const lease = await prisma.lease.findFirst({
    where: {
      id: leaseId,
      status: "active",
      room: { property: { ownerId: user.id, deletedAt: null } },
    },
    include: { room: true, tenant: true },
  });

  if (!lease) return { error: "Không tìm thấy phiên thuê đang hoạt động." };

  const targetRoom = await prisma.room.findFirst({
    where: {
      id: targetRoomId,
      deletedAt: null,
      status: "vacant",
      property: { ownerId: user.id, deletedAt: null },
    },
  });

  if (!targetRoom) {
    return { error: "Phòng đích không hợp lệ hoặc hiện không còn trống." };
  }

  const transferDate = new Date(transferDateStr);

  await prisma.$transaction([
    prisma.lease.update({
      where: { id: lease.id },
      data: {
        status: "moved_out",
        moveOutDate: transferDate,
      },
    }),
    prisma.room.update({
      where: { id: lease.roomId },
      data: { status: "vacant" },
    }),
    prisma.lease.create({
      data: {
        roomId: targetRoom.id,
        tenantId: lease.tenantId,
        moveInDate: transferDate,
        contractEndDate: lease.contractEndDate,
        monthlyRent:
          newMonthlyRent > 0 ? newMonthlyRent : Number(targetRoom.baseRent),
        depositAmount: lease.depositAmount,
        occupantsCount: lease.occupantsCount,
        motorbikeCount: lease.motorbikeCount,
        serviceOverrides:
          lease.serviceOverrides === null
            ? Prisma.JsonNull
            : (lease.serviceOverrides as Prisma.InputJsonValue),
        status: "active",
      },
    }),
    prisma.room.update({
      where: { id: targetRoom.id },
      data: { status: "occupied" },
    }),
  ]);

  revalidatePath("/app/nha");
  revalidatePath("/app/khach-thue");
  return {
    success: `Đã chuyển khách ${lease.tenant.fullName} từ P.${lease.room.code} sang P.${targetRoom.code}.`,
  };
}
