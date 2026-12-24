"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export interface IssueActionResult {
  error?: string;
  success?: string;
}

const createIssueSchema = z.object({
  roomId: z.string().uuid("Vui lòng chọn phòng"),
  description: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả sự cố (ít nhất 3 ký tự)")
    .max(1000),
});

const portalIssueSchema = z.object({
  slug: z.string().min(4),
  description: z
    .string()
    .trim()
    .min(3, "Vui lòng mô tả tình trạng hư hỏng (ít nhất 3 ký tự)")
    .max(1000),
});

export async function reportIssueFromPortalAction(
  formData: FormData
): Promise<IssueActionResult> {
  const parsed = portalIssueSchema.safeParse({
    slug: formData.get("slug"),
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  const invoice = await prisma.invoice.findUnique({
    where: { publicSlug: parsed.data.slug },
    include: {
      lease: { include: { tenant: { select: { fullName: true } } } },
    },
  });

  if (!invoice) {
    return { error: "Liên kết hoá đơn không hợp lệ." };
  }

  await prisma.issue.create({
    data: {
      ownerId: invoice.ownerId,
      propertyId: invoice.propertyId,
      roomId: invoice.roomId,
      reportedSource: "tenant_portal",
      reporterName: invoice.lease.tenant.fullName,
      description: parsed.data.description,
      status: "open",
    },
  });

  revalidatePath("/app/su-co");
  return {
    success: "Đã gửi báo hỏng tới chủ nhà! Chủ nhà sẽ liên hệ xử lý sớm nhất.",
  };
}

export async function createInternalIssueAction(
  formData: FormData
): Promise<IssueActionResult> {
  const user = await requireUser();
  const parsed = createIssueSchema.safeParse({
    roomId: formData.get("roomId"),
    description: formData.get("description"),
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

  await prisma.issue.create({
    data: {
      ownerId: user.id,
      propertyId: room.propertyId,
      roomId: room.id,
      reportedSource: "internal",
      reporterName: user.fullName,
      description: parsed.data.description,
      status: "open",
    },
  });

  revalidatePath("/app/su-co");
  return { success: "Đã ghi nhận sự cố mới." };
}

export async function toggleIssueStatusAction(
  issueId: string
): Promise<IssueActionResult> {
  const user = await requireUser();
  const issue = await prisma.issue.findFirst({
    where: { id: issueId, ownerId: user.id },
  });

  if (!issue) {
    return { error: "Không tìm thấy sự cố." };
  }

  const nextStatus = issue.status === "open" ? "resolved" : "open";
  await prisma.issue.update({
    where: { id: issue.id },
    data: {
      status: nextStatus,
      resolvedAt: nextStatus === "resolved" ? new Date() : null,
    },
  });

  revalidatePath("/app/su-co");
  return {
    success:
      nextStatus === "resolved"
        ? "Đã đánh dấu hoàn thành sự cố."
        : "Đã mở lại sự cố.",
  };
}

export async function deleteIssueAction(
  issueId: string
): Promise<IssueActionResult> {
  const user = await requireUser();
  const existing = await prisma.issue.findFirst({
    where: { id: issueId, ownerId: user.id },
    select: { id: true },
  });
  if (!existing) return { error: "Không tìm thấy sự cố." };

  await prisma.issue.delete({ where: { id: existing.id } });
  revalidatePath("/app/su-co");
  return { success: "Đã xoá sự cố." };
}
