import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentPeriod } from "@/lib/format";
import { getPreviousPeriod } from "@/lib/calculations";
import {
  BatchMeterForm,
  type MeterRoomRow,
} from "@/modules/meters/components/BatchMeterForm";

export const metadata: Metadata = {
  title: "Ghi điện / nước",
};

export default async function PropertyMeterPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { period: rawPeriod } = await searchParams;
  const period =
    rawPeriod && /^\d{4}-\d{2}$/.test(rawPeriod)
      ? rawPeriod
      : getCurrentPeriod();
  const prevPeriod = getPreviousPeriod(period);

  const property = await prisma.property.findFirst({
    where: { id, ownerId: user.id, deletedAt: null },
    include: {
      rooms: {
        where: { deletedAt: null },
        orderBy: [{ floor: "asc" }, { code: "asc" }],
        include: {
          leases: {
            where: { status: "active" },
            take: 1,
            include: { tenant: true },
          },
          meterReadings: {
            where: { period: { in: [period, prevPeriod] } },
          },
          invoices: {
            where: { period, status: { not: "cancelled" } },
            take: 1,
          },
        },
      },
    },
  });

  if (!property) {
    notFound();
  }

  const initialRows: MeterRoomRow[] = property.rooms.map((room) => {
    const currentMeter = room.meterReadings.find((m) => m.period === period);
    const prevMeter = room.meterReadings.find((m) => m.period === prevPeriod);
    const activeLease = room.leases[0];
    const existingInvoice = room.invoices[0];

    const elecOld = currentMeter
      ? Number(currentMeter.elecOld)
      : prevMeter
        ? Number(prevMeter.elecNew)
        : Number(room.initialElec);
    const elecNew = currentMeter ? Number(currentMeter.elecNew) : elecOld;

    const waterOld = currentMeter
      ? Number(currentMeter.waterOld)
      : prevMeter
        ? Number(prevMeter.waterNew)
        : Number(room.initialWater);
    const waterNew = currentMeter ? Number(currentMeter.waterNew) : waterOld;

    return {
      roomId: room.id,
      code: room.code,
      floor: room.floor,
      tenantName: activeLease?.tenant.fullName ?? null,
      hasInvoice: Boolean(existingInvoice),
      invoiceId: existingInvoice?.id ?? null,
      elecOld,
      elecNew,
      waterOld,
      waterNew,
    };
  });

  return (
    <BatchMeterForm
      propertyId={property.id}
      propertyName={property.name}
      period={period}
      elecPrice={Number(property.elecPrice)}
      waterMode={property.waterMode}
      waterPrice={Number(property.waterPrice)}
      initialRows={initialRows}
    />
  );
}
