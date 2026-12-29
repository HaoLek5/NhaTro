"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatVnd } from "@/lib/format";
import {
  generateVerificationCode,
  renderContractText,
  verifyTenantCccdLast4,
} from "@/lib/contract-template";

export interface ContractActionResult {
  error?: string;
  success?: string;
  contractId?: string;
}

const createContractSchema = z.object({
  leaseId: z.string().uuid("Vui lòng chọn phòng/khách thuê"),
  title: z.string().trim().min(2).max(200).optional(),
  startDate: z.string().min(1, "Vui lòng chọn ngày bắt đầu"),
  endDate: z.string().optional().or(z.literal("")),
  agreedRent: z.coerce.number().min(0),
  agreedDeposit: z.coerce.number().min(0),
  extraTerms: z.string().trim().max(2000).optional().or(z.literal("")),
});

export async function createContractAction(
  formData: FormData
): Promise<ContractActionResult> {
  const user = await requireUser();
  const parsed = createContractSchema.safeParse({
    leaseId: formData.get("leaseId"),
    title: formData.get("title") || undefined,
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate") ?? "",
    agreedRent: formData.get("agreedRent") ?? 0,
    agreedDeposit: formData.get("agreedDeposit") ?? 0,
    extraTerms: formData.get("extraTerms") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const lease = await prisma.lease.findFirst({
    where: {
      id: parsed.data.leaseId,
      room: { property: { ownerId: user.id, deletedAt: null } },
    },
    include: {
      tenant: true,
      room: {
        include: {
          property: true,
          assets: true,
        },
      },
    },
  });

  if (!lease) return { error: "Không tìm thấy phiên thuê." };

  const prop = lease.room.property;
  const waterDesc =
    prop.waterMode === "fixed"
      ? `${formatVnd(Number(prop.waterPrice))}/phòng/tháng`
      : prop.waterMode === "per_person"
        ? `${formatVnd(Number(prop.waterPrice))}/người/tháng`
        : `${formatVnd(Number(prop.waterPrice))}/m³`;

  const startDateObj = new Date(parsed.data.startDate);
  const endDateObj = parsed.data.endDate ? new Date(parsed.data.endDate) : null;

  const renderedContent = renderContractText({
    ownerName: user.fullName,
    ownerPhone: user.phone,
    tenantName: lease.tenant.fullName,
    tenantPhone: lease.tenant.phone,
    tenantCccd: lease.tenant.cccdNumber,
    propertyName: prop.name,
    propertyAddress: prop.address,
    roomCode: lease.room.code,
    floor: lease.room.floor,
    startDate: startDateObj.toLocaleDateString("vi-VN"),
    endDate: endDateObj ? endDateObj.toLocaleDateString("vi-VN") : null,
    agreedRent: parsed.data.agreedRent,
    agreedDeposit: parsed.data.agreedDeposit,
    elecPrice: Number(prop.elecPrice),
    waterDesc,
    dueDay: prop.dueDay,
    assets: lease.room.assets.map((a) => ({
      name: a.name,
      quantity: a.quantity,
      condition: a.condition,
    })),
    extraTerms: parsed.data.extraTerms || null,
  });

  const contract = await prisma.contract.create({
    data: {
      ownerId: user.id,
      leaseId: lease.id,
      roomId: lease.roomId,
      title:
        parsed.data.title ||
        `Hợp đồng thuê P.${lease.room.code} - ${lease.tenant.fullName}`,
      startDate: startDateObj,
      endDate: endDateObj,
      agreedRent: parsed.data.agreedRent,
      agreedDeposit: parsed.data.agreedDeposit,
      extraTerms: parsed.data.extraTerms || null,
      renderedContent,
      verificationCode: generateVerificationCode(),
      status: "draft",
      signToken: crypto.randomBytes(6).toString("hex"),
    },
  });

  revalidatePath("/app/hop-dong");
  redirect(`/app/hop-dong/${contract.id}`);
}

export async function ownerSignContractAction(payload: {
  contractId: string;
  signatureDataUrl: string;
}): Promise<ContractActionResult> {
  const user = await requireUser();
  if (!payload.signatureDataUrl.startsWith("data:image/png;base64,")) {
    return { error: "Vui lòng ký vào khung chữ ký trước khi xác nhận." };
  }

  const contract = await prisma.contract.findFirst({
    where: {
      id: payload.contractId,
      ownerId: user.id,
      status: { in: ["draft", "pending_signature"] },
    },
  });
  if (!contract) return { error: "Không tìm thấy hợp đồng." };

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.contract.update({
    where: { id: contract.id },
    data: {
      ownerSignatureData: payload.signatureDataUrl,
      ownerSignedAt: new Date(),
      status: "pending_signature",
      signTokenExpiresAt: expiresAt,
    },
  });

  revalidatePath(`/app/hop-dong/${contract.id}`);
  revalidatePath("/app/hop-dong");
  return {
    success: "Đã lưu chữ ký Bên A và mở link ký 7 ngày cho khách thuê.",
  };
}

export async function markPaperSignedAction(
  contractId: string
): Promise<ContractActionResult> {
  const user = await requireUser();
  const contract = await prisma.contract.findFirst({
    where: { id: contractId, ownerId: user.id },
  });
  if (!contract) return { error: "Không tìm thấy hợp đồng." };

  const now = new Date();
  await prisma.contract.update({
    where: { id: contract.id },
    data: {
      status: "signed",
      ownerSignedAt: contract.ownerSignedAt ?? now,
      tenantSignedAt: contract.tenantSignedAt ?? now,
    },
  });

  revalidatePath(`/app/hop-dong/${contract.id}`);
  revalidatePath("/app/hop-dong");
  return { success: "Đã xác nhận hai bên ký bản giấy thành công." };
}

export async function cancelContractAction(
  contractId: string
): Promise<ContractActionResult> {
  const user = await requireUser();
  const contract = await prisma.contract.findFirst({
    where: { id: contractId, ownerId: user.id },
  });
  if (!contract) return { error: "Không tìm thấy hợp đồng." };

  await prisma.contract.update({
    where: { id: contract.id },
    data: { status: "cancelled" },
  });

  revalidatePath(`/app/hop-dong/${contract.id}`);
  revalidatePath("/app/hop-dong");
  return { success: "Đã huỷ bản hợp đồng này." };
}

export async function tenantSignContractAction(payload: {
  token: string;
  cccdLast4: string;
  signatureDataUrl: string;
}): Promise<ContractActionResult> {
  if (!payload.signatureDataUrl.startsWith("data:image/png;base64,")) {
    return { error: "Vui lòng ký tên vào khung chữ ký." };
  }

  const contract = await prisma.contract.findUnique({
    where: { signToken: payload.token },
    include: {
      lease: { include: { tenant: { select: { cccdNumber: true } } } },
    },
  });

  if (!contract || contract.status !== "pending_signature") {
    return { error: "Liên kết ký hợp đồng không hợp lệ hoặc đã hoàn tất." };
  }

  if (
    contract.signTokenExpiresAt &&
    contract.signTokenExpiresAt.getTime() < Date.now()
  ) {
    return { error: "Liên kết ký đã hết hạn (quá 7 ngày). Vui lòng liên hệ chủ nhà." };
  }

  if (!verifyTenantCccdLast4(contract.lease.tenant.cccdNumber, payload.cccdLast4)) {
    return { error: "4 số cuối CCCD chưa khớp với hồ sơ thuê phòng." };
  }

  await prisma.contract.update({
    where: { id: contract.id },
    data: {
      tenantSignatureData: payload.signatureDataUrl,
      tenantSignedAt: new Date(),
      status: "signed",
    },
  });

  revalidatePath(`/ky-hop-dong/${payload.token}`);
  revalidatePath(`/app/hop-dong/${contract.id}`);
  revalidatePath("/app/hop-dong");
  return { success: "Ký hợp đồng điện tử thành công!" };
}
