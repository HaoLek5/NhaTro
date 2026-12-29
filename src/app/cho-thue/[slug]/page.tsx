import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Building2, MapPin, Phone, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatVnd } from "@/lib/format";
import { BookViewingForm } from "@/modules/listings/components/BookViewingForm";

export const metadata: Metadata = {
  title: "Phòng cho thuê",
};

export default async function PublicRoomListingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const listing = await prisma.publicListing.findFirst({
    where: { slug, isPublished: true },
    include: {
      owner: { select: { fullName: true, phone: true } },
      room: {
        include: {
          property: true,
        },
      },
    },
  });

  if (!listing) notFound();

  const prop = listing.room.property;
  const amenities = Array.isArray(listing.amenities)
    ? (listing.amenities as string[])
    : [];
  const phone = listing.contactPhone || listing.owner.phone;

  return (
    <main className="min-h-screen bg-[#f4f6f8] px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="bg-emerald-600 px-6 py-6 text-white">
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-100">
              <Building2 className="h-4 w-4" />
              {prop.name}
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              Cho thuê Phòng {listing.room.code} (Tầng {listing.room.floor})
            </h1>
            <p className="mt-2 text-xl font-extrabold text-amber-200">
              {formatVnd(Number(listing.room.baseRent))}{" "}
              <span className="text-sm font-normal text-emerald-100">
                / tháng
              </span>
            </p>
          </div>

          <div className="space-y-6 p-6">
            {/* Thông số phòng */}
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              {listing.areaM2 && (
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-gray-500">Diện tích</p>
                  <p className="mt-0.5 text-sm font-bold text-gray-900">
                    {Number(listing.areaM2)} m²
                  </p>
                </div>
              )}
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-gray-500">Ở tối đa</p>
                <p className="mt-0.5 flex items-center gap-1 text-sm font-bold text-gray-900">
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  {listing.maxOccupants} người
                </p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-gray-500">Tiền cọc</p>
                <p className="mt-0.5 text-sm font-bold text-gray-900">
                  {formatVnd(Number(listing.depositAmount))}
                </p>
              </div>
            </div>

            {/* Tiện ích */}
            {amenities.length > 0 && (
              <div>
                <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">
                  Tiện ích có sẵn
                </h2>
                <div className="flex flex-wrap gap-2">
                  {amenities.map((a) => (
                    <span
                      key={a}
                      className="rounded-xl bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                    >
                      ✓ {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Điện nước & dịch vụ */}
            <div>
              <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">
                Chi phí điện, nước & dịch vụ
              </h2>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-gray-100 bg-gray-50 p-4 text-xs">
                <p>
                  Điện: <strong>{formatVnd(Number(prop.elecPrice))}/kWh</strong>
                </p>
                <p>
                  Nước:{" "}
                  <strong>
                    {formatVnd(Number(prop.waterPrice))}
                    {prop.waterMode === "per_person"
                      ? "/người"
                      : prop.waterMode === "per_m3"
                        ? "/m³"
                        : "/phòng"}
                  </strong>
                </p>
                <p>
                  Internet: <strong>{formatVnd(Number(prop.internetFee))}</strong>
                </p>
                <p>
                  Giữ xe máy:{" "}
                  <strong>{formatVnd(Number(prop.motorbikeFee))}/xe</strong>
                </p>
              </div>
            </div>

            {listing.description && (
              <div>
                <h2 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-gray-500">
                  Giới thiệu thêm
                </h2>
                <p className="whitespace-pre-line text-sm text-gray-700">
                  {listing.description}
                </p>
              </div>
            )}

            {/* Địa chỉ & Liên hệ */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-xs text-gray-600">
              <div>
                {prop.address && (
                  <p className="flex items-center gap-1 font-medium text-gray-800">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {prop.address}
                  </p>
                )}
                {listing.mapsUrl && (
                  <a
                    href={listing.mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block font-semibold text-emerald-700 underline"
                  >
                    Xem vị trí trên Google Maps →
                  </a>
                )}
              </div>

              {phone && (
                <a
                  href={`tel:${phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Gọi / Zalo: {phone}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Form đặt lịch xem phòng */}
        <BookViewingForm slug={slug} />
      </div>
    </main>
  );
}
