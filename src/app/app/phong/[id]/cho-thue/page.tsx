import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PublicListingConfigForm } from "@/modules/listings/components/PublicListingConfigForm";

export const metadata: Metadata = {
  title: "Đăng phòng tìm khách",
};

export default async function RoomPublicListingConfigPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const room = await prisma.room.findFirst({
    where: {
      id,
      deletedAt: null,
      property: { ownerId: user.id, deletedAt: null },
    },
    include: {
      property: true,
      publicListing: true,
    },
  });

  if (!room) notFound();

  const defaultSlug = `phong-${room.code.toLowerCase().replace(/[^a-z0-9]/g, "")}-${room.id.slice(0, 6)}`;
  const listing = room.publicListing;
  const amenities = Array.isArray(listing?.amenities)
    ? (listing.amenities as string[])
    : [];

  return (
    <PublicListingConfigForm
      roomId={room.id}
      roomCode={room.code}
      propertyId={room.propertyId}
      propertyName={room.property.name}
      appUrl={process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}
      initial={{
        slug: listing?.slug ?? defaultSlug,
        isPublished: listing?.isPublished ?? true,
        areaM2: listing?.areaM2 ? String(listing.areaM2) : "",
        maxOccupants: listing?.maxOccupants ?? 2,
        depositAmount: listing
          ? Number(listing.depositAmount)
          : Number(room.baseRent),
        availableFrom: listing?.availableFrom
          ? listing.availableFrom.toISOString().slice(0, 10)
          : "",
        amenities,
        mapsUrl: listing?.mapsUrl ?? "",
        contactPhone: listing?.contactPhone ?? user.phone ?? "",
        description: listing?.description ?? "",
      }}
    />
  );
}
