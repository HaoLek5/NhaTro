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
import {
  generateSingleInvoiceSchema,
  updateInvoiceItemsSchema,
} from "./schema";

export interface InvoiceActionResult {
  error?: string;
  success?: string;
  invoiceId?: string;
  publicSlug?: string;
}

export async function generateSingleInvoiceAction(payload: {
  roomId: string;
  period: string;
}): Promise<InvoiceActionResult> {
  const user = await requireUser();
  const parsed = generateSingleInvoiceSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const { roomId, period } = parsed.data;

  const room = await prisma.room.findFirst({
    where: {
      id: roomId,
      deletedAt: null,
      property: { ownerId: user.id, deletedAt: null },
    },
    include: {
      property: true,
      leases: { where: { status: "active" }, take: 1 },
      meterReadings: { where: { period }, take: 1 },
    },
  });

  if (!room) return { error: "Không tìm thấy phòng." };
  const activeLease = room.leases[0];
  if (!activeLease) return { error: "Phòng này hiện chưa có khách thuê." };

  const existing = await prisma.invoice.findFirst({
    where: { roomId: room.id, period, status: { not: "cancelled" } },
  });
  if (existing) {
    return {
      error: "Phòng này đã có hoá đơn trong kỳ này.",
      invoiceId: existing.id,
    };
  }

  const meter = room.meterReadings[0];
  const billingMode =
    room.property.billingMode === "advance_rent"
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
      elecPrice: Number(room.property.elecPrice),
      waterMode: room.property.waterMode,
      waterPrice: Number(room.property.waterPrice),
      internetFee: Number(room.property.internetFee),
      trashFee: Number(room.property.trashFee),
      serviceFee: Number(room.property.serviceFee),
      motorbikeFee: Number(room.property.motorbikeFee),
    },
    meter: meter
      ? {
          elecOld: Number(meter.elecOld),
          elecNew: Number(meter.elecNew),
          waterOld: Number(meter.waterOld),
          waterNew: Number(meter.waterNew),
        }
      : null,
  });

  const totalAmount = draftItems.reduce((sum, item) => sum + item.amount, 0);
  const dueDate = computeDueDate(period, room.property.dueDay, billingMode);
  const status = deriveInvoiceStatus({ totalAmount, paidAmount: 0, dueDate });

  const invoice = await prisma.invoice.create({
    data: {
      ownerId: user.id,
      propertyId: room.propertyId,
      roomId: room.id,
      leaseId: activeLease.id,
      meterReadingId: meter?.id ?? null,
      period,
      transferCode: buildTransferCode(room.code, period),
      publicSlug: crypto.randomBytes(6).toString("hex"),
      dueDate,
      totalAmount,
      paidAmount: 0,
      status,
      items: { create: draftItems },
    },
  });

  revalidatePath("/app/hoa-don");
  revalidatePath("/app/nha");
  return {
    success: `Đã lập hoá đơn phòng ${room.code}.`,
    invoiceId: invoice.id,
  };
}

export async function updateInvoiceItemsAction(payload: {
  invoiceId: string;
  note?: string;
  items: {
    itemType: "rent" | "elec" | "water" | "service" | "parking" | "surcharge";
    label: string;
    quantity: number;
    unitPrice: number;
  }[];
}): Promise<InvoiceActionResult> {
  const user = await requireUser();
  const parsed = updateInvoiceItemsSchema.safeParse(payload);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const invoice = await prisma.invoice.findFirst({
    where: { id: parsed.data.invoiceId, ownerId: user.id },
  });

  if (!invoice) {
    return { error: "Không tìm thấy hoá đơn." };
  }

  const normalizedItems = parsed.data.items.map((item, idx) => {
    const amount = Math.round(item.quantity * item.unitPrice);
    return {
      itemType: item.itemType,
      label: item.label,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      amount,
      sortOrder: idx + 1,
    };
  });

  const totalAmount = normalizedItems.reduce((sum, i) => sum + i.amount, 0);
  const status = deriveInvoiceStatus({
    totalAmount,
    paidAmount: Number(invoice.paidAmount),
    dueDate: invoice.dueDate,
    currentStatus: invoice.status,
  });

  await prisma.$transaction([
    prisma.invoiceItem.deleteMany({ where: { invoiceId: invoice.id } }),
    prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        totalAmount,
        status,
        note: parsed.data.note || null,
        items: { create: normalizedItems },
      },
    }),
  ]);

  revalidatePath(`/app/hoa-don/${invoice.id}`);
  revalidatePath("/app/hoa-don");
  revalidatePath(`/hd/${invoice.publicSlug}`);
  return { success: "Đã cập nhật chi tiết hoá đơn." };
}

export async function regenerateInvoiceSlugAction(
  invoiceId: string
): Promise<InvoiceActionResult> {
  const user = await requireUser();
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, ownerId: user.id },
  });

  if (!invoice) return { error: "Không tìm thấy hoá đơn." };

  const newSlug = crypto.randomBytes(6).toString("hex");
  await prisma.invoice.update({
    where: { id: invoice.id },
    data: { publicSlug: newSlug },
  });

  revalidatePath(`/app/hoa-don/${invoice.id}`);
  return {
    success: "Đã tạo link hoá đơn mới (link cũ đã bị thu hồi).",
    publicSlug: newSlug,
  };
}

export async function markInvoiceRemindedAction(
  invoiceId: string
): Promise<InvoiceActionResult> {
  const user = await requireUser();
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, ownerId: user.id },
    select: { id: true },
  });
  if (!invoice) return { error: "Không tìm thấy hoá đơn." };

  await prisma.invoice.update({
    where: { id: invoice.id },
    data: { zaloRemindedAt: new Date() },
  });

  revalidatePath("/app/nhac-zalo");
  return { success: "Đã ghi nhận thời điểm nhắc Zalo." };
}
