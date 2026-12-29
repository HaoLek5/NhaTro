"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  buildInvoiceDraftItems,
  buildTransferCode,
  computeDueDate,
  deriveInvoiceStatus,
} from "@/lib/calculations";
import { saveBatchMetersSchema } from "./schema";

export interface MeterActionResult {
  error?: string;
  success?: string;
  createdInvoices?: number;
}

export async function saveBatchMetersAction(payload: {
  propertyId: string;
  period: string;
  rows: {
    roomId: string;
    elecOld: number;
    elecNew: number;
    waterOld: number;
    waterNew: number;
  }[];
  autoGenerateInvoices: boolean;
}): Promise<MeterActionResult> {
  const user = await requireUser();
  const parsed = saveBatchMetersSchema.safeParse(payload);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { propertyId, period, rows, autoGenerateInvoices } = parsed.data;

  const property = await prisma.property.findFirst({
    where: { id: propertyId, ownerId: user.id, deletedAt: null },
    include: {
      rooms: {
        where: { deletedAt: null },
        include: {
          leases: {
            where: { status: "active" },
            take: 1,
          },
        },
      },
    },
  });

  if (!property) {
    return { error: "Không tìm thấy nhà trọ." };
  }

  const roomMap = new Map(property.rooms.map((r) => [r.id, r]));
  for (const row of rows) {
    if (!roomMap.has(row.roomId)) {
      return { error: "Có phòng không thuộc nhà trọ này." };
    }
  }

  let createdInvoices = 0;

  await prisma.$transaction(async (tx) => {
    for (const row of rows) {
      const meter = await tx.meterReading.upsert({
        where: {
          roomId_period: {
            roomId: row.roomId,
            period,
          },
        },
        update: {
          elecOld: row.elecOld,
          elecNew: row.elecNew,
          waterOld: row.waterOld,
          waterNew: row.waterNew,
          recordedAt: new Date(),
        },
        create: {
          roomId: row.roomId,
          period,
          elecOld: row.elecOld,
          elecNew: row.elecNew,
          waterOld: row.waterOld,
          waterNew: row.waterNew,
        },
      });

      if (!autoGenerateInvoices) continue;

      const room = roomMap.get(row.roomId);
      const activeLease = room?.leases[0];
      if (!room || !activeLease) continue;

      const existingInvoice = await tx.invoice.findFirst({
        where: {
          roomId: room.id,
          period,
          status: { not: "cancelled" },
        },
      });

      if (existingInvoice) continue;

      const billingMode =
        property.billingMode === "advance_rent"
          ? ("advance_rent" as const)
          : ("same_period" as const);

      const draftItems = buildInvoiceDraftItems({
        period,
        billingMode,
        moveInDate: activeLease.moveInDate,
        monthlyRent: Number(activeLease.monthlyRent),
        occupantsCount: activeLease.occupantsCount,
        motorbikeCount: activeLease.motorbikeCount,
        serviceOverrides:
          activeLease.serviceOverrides &&
          typeof activeLease.serviceOverrides === "object" &&
          !Array.isArray(activeLease.serviceOverrides)
            ? (activeLease.serviceOverrides as Record<string, number>)
            : null,
        propertyFees: {
          elecPrice: Number(property.elecPrice),
          waterMode: property.waterMode,
          waterPrice: Number(property.waterPrice),
          internetFee: Number(property.internetFee),
          trashFee: Number(property.trashFee),
          serviceFee: Number(property.serviceFee),
          motorbikeFee: Number(property.motorbikeFee),
        },
        meter: {
          elecOld: row.elecOld,
          elecNew: row.elecNew,
          waterOld: row.waterOld,
          waterNew: row.waterNew,
        },
      });

      const totalAmount = draftItems.reduce((sum, item) => sum + item.amount, 0);
      const dueDate = computeDueDate(period, property.dueDay, billingMode);
      const status = deriveInvoiceStatus({
        totalAmount,
        paidAmount: 0,
        dueDate,
      });

      await tx.invoice.create({
        data: {
          ownerId: user.id,
          propertyId: property.id,
          roomId: room.id,
          leaseId: activeLease.id,
          meterReadingId: meter.id,
          period,
          transferCode: buildTransferCode(room.code, period),
          publicSlug: crypto.randomBytes(6).toString("hex"),
          dueDate,
          totalAmount,
          paidAmount: 0,
          status,
          items: {
            create: draftItems,
          },
        },
      });

      createdInvoices++;
    }
  });

  revalidatePath(`/app/nha/${propertyId}/dien-nuoc`);
  revalidatePath("/app/nha");
  revalidatePath("/app/hoa-don");

  return {
    success: autoGenerateInvoices
      ? `Đã lưu chỉ số điện/nước và lập ${createdInvoices} hoá đơn mới.`
      : `Đã lưu chỉ số điện/nước cho ${rows.length} phòng.`,
    createdInvoices,
  };
}
