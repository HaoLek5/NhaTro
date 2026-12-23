import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { PropertyForm } from "@/modules/properties/components/PropertyForm";

export const metadata: Metadata = {
  title: "Thêm nhà mới",
};

export default async function NewPropertyPage() {
  await requireUser();
  return <PropertyForm mode="create" />;
}
