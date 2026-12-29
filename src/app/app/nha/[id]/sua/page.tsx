import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PropertyForm } from "@/modules/properties/components/PropertyForm";

export const metadata: Metadata = {
  title: "Sửa thông tin nhà",
};

export default async function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const property = await prisma.property.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
  });

  if (!property) {
    notFound();
  }

  return (
    <PropertyForm
      mode="edit"
      initialData={{
        id: property.id,
        name: property.name,
        address: property.address ?? "",
        elecPrice: Number(property.elecPrice),
        waterMode: property.waterMode,
        waterPrice: Number(property.waterPrice),
        internetFee: Number(property.internetFee),
        trashFee: Number(property.trashFee),
        serviceFee: Number(property.serviceFee),
        motorbikeFee: Number(property.motorbikeFee),
        dueDay: property.dueDay,
        billingMode:
          property.billingMode === "same_period"
            ? "same_period"
            : "advance_rent",
        isSubleased: property.isSubleased,
        masterLandlordRent: Number(property.masterLandlordRent),
        masterLandlordName: property.masterLandlordName ?? "",
        masterLandlordPhone: property.masterLandlordPhone ?? "",
        note: property.note ?? "",
      }}
    />
  );
}
