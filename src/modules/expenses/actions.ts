"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { createExpenseSchema } from "./schema";

export interface ExpenseActionResult {
  error?: string;
  success?: string;
}

export async function createExpenseAction(
  formData: FormData
): Promise<ExpenseActionResult> {
  const user = await requireUser();
  const parsed = createExpenseSchema.safeParse({
    description: formData.get("description"),
    amount: formData.get("amount"),
    expenseDate: formData.get("expenseDate"),
    propertyId: formData.get("propertyId") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" };
  }

  let propertyId: string | null = null;
  if (parsed.data.propertyId) {
    const property = await prisma.property.findFirst({
      where: {
        id: parsed.data.propertyId,
        ownerId: user.id,
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!property) {
      return { error: "Không tìm thấy nhà trọ được chọn." };
    }
    propertyId = property.id;
  }

  await prisma.expense.create({
    data: {
      ownerId: user.id,
      propertyId,
      description: parsed.data.description,
      amount: parsed.data.amount,
      expenseDate: new Date(parsed.data.expenseDate),
    },
  });

  revalidatePath("/app/thu-chi");
  revalidatePath("/app/bao-cao");
  return { success: "Đã ghi nhận khoản chi." };
}

export async function deleteExpenseAction(
  expenseId: string
): Promise<ExpenseActionResult> {
  const user = await requireUser();

  const existing = await prisma.expense.findFirst({
    where: { id: expenseId, ownerId: user.id },
    select: { id: true },
  });

  if (!existing) {
    return { error: "Không tìm thấy khoản chi." };
  }

  await prisma.expense.delete({ where: { id: existing.id } });

  revalidatePath("/app/thu-chi");
  revalidatePath("/app/bao-cao");
  return { success: "Đã xoá khoản chi." };
}
