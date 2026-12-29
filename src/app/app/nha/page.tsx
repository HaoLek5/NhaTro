import type { Metadata } from "next";
import { getGreetingName, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatPeriodLabel, getCurrentPeriod } from "@/lib/format";
import {
  PropertiesWorkspace,
  type SerializedProperty,
} from "@/modules/properties/components/PropertiesWorkspace";

export const metadata: Metadata = {
  title: "Quản lý nhà",
};

function toDateIso(date: Date | null | undefined): string | null {
  if (!date) return null;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default async function PropertiesOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ property?: string; room?: string }>;
}) {
  const user = await requireUser();
  const { property: initialPropertyId, room: initialRoomId } =
    await searchParams;

  const greetingName = getGreetingName(user);
  const currentPeriod = getCurrentPeriod();
  const periodLabel = formatPeriodLabel(currentPeriod);
  const missingBank = !user.bankCode || !user.bankAccountNumber;

  const rawProperties = await prisma.property.findMany({
    where: { ownerId: user.id, deletedAt: null },
    orderBy: { createdAt: "asc" },
    include: {
      rooms: {
        where: { deletedAt: null },
        orderBy: [{ floor: "asc" }, { code: "asc" }],
        include: {
          leases: {
            where: { status: "active" },
            take: 1,
            include: {
              tenant: true,
              invoices: {
                where: { status: { in: ["unpaid", "partial", "overdue"] } },
                orderBy: { dueDate: "asc" },
                select: {
                  id: true,
                  period: true,
                  totalAmount: true,
                  paidAmount: true,
                  status: true,
                  dueDate: true,
                },
              },
            },
          },
          invoices: {
            where: { period: currentPeriod, status: { not: "cancelled" } },
            take: 1,
            select: { id: true, status: true },
          },
          meterReadings: {
            orderBy: { period: "desc" },
            take: 1,
            select: { period: true, elecNew: true, waterNew: true },
          },
          assets: {
            orderBy: { name: "asc" },
            select: { id: true, name: true, quantity: true, condition: true },
          },
          reservations: {
            where: { status: "active" },
            take: 1,
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  const properties: SerializedProperty[] = rawProperties.map((prop) => ({
    id: prop.id,
    name: prop.name,
    address: prop.address,
    dueDay: prop.dueDay,
    isSubleased: prop.isSubleased,
    masterLandlordRent: Number(prop.masterLandlordRent),
    fees: {
      elecPrice: Number(prop.elecPrice),
      waterMode: prop.waterMode,
      waterPrice: Number(prop.waterPrice),
      internetFee: Number(prop.internetFee),
      trashFee: Number(prop.trashFee),
      serviceFee: Number(prop.serviceFee),
      motorbikeFee: Number(prop.motorbikeFee),
    },
    rooms: prop.rooms.map((room) => {
      const activeLease = room.leases[0] ?? null;
      const currentInvoice = room.invoices[0] ?? null;
      const latestMeter = room.meterReadings[0] ?? null;
      const activeReservation = room.reservations[0] ?? null;
      return {
        id: room.id,
        code: room.code,
        floor: room.floor,
        baseRent: Number(room.baseRent),
        status: room.status,
        note: room.note,
        initialElec: Number(room.initialElec),
        initialWater: Number(room.initialWater),
        latestElec: latestMeter
          ? Number(latestMeter.elecNew)
          : Number(room.initialElec),
        latestWater: latestMeter
          ? Number(latestMeter.waterNew)
          : Number(room.initialWater),
        latestMeterPeriod: latestMeter?.period ?? null,
        assets: room.assets,
        activeReservation: activeReservation
          ? {
              id: activeReservation.id,
              bookerName: activeReservation.bookerName,
              phone: activeReservation.phone,
              depositAmount: Number(activeReservation.depositAmount),
              expectedMoveInDate:
                toDateIso(activeReservation.expectedMoveInDate) ?? "",
              note: activeReservation.note,
            }
          : null,
        currentInvoiceId: currentInvoice?.id ?? null,
        currentInvoiceStatus:
          currentInvoice && currentInvoice.status !== "cancelled"
            ? currentInvoice.status
            : null,
        activeLease: activeLease
          ? {
              id: activeLease.id,
              moveInDate: toDateIso(activeLease.moveInDate) ?? "",
              contractEndDate: toDateIso(activeLease.contractEndDate),
              monthlyRent: Number(activeLease.monthlyRent),
              depositAmount: Number(activeLease.depositAmount),
              occupantsCount: activeLease.occupantsCount,
              motorbikeCount: activeLease.motorbikeCount,
              serviceOverrides:
                activeLease.serviceOverrides &&
                typeof activeLease.serviceOverrides === "object" &&
                !Array.isArray(activeLease.serviceOverrides)
                  ? (activeLease.serviceOverrides as Record<string, number>)
                  : null,
              tenant: {
                id: activeLease.tenant.id,
                fullName: activeLease.tenant.fullName,
                phone: activeLease.tenant.phone,
                cccdNumber: activeLease.tenant.cccdNumber,
                note: activeLease.tenant.note,
              },
              unpaidInvoices: activeLease.invoices
                .map((inv) => ({
                  id: inv.id,
                  period: inv.period,
                  totalAmount: Number(inv.totalAmount),
                  paidAmount: Number(inv.paidAmount),
                  remaining: Math.max(
                    0,
                    Number(inv.totalAmount) - Number(inv.paidAmount)
                  ),
                  status: inv.status,
                  dueDate: toDateIso(inv.dueDate) ?? "",
                }))
                .filter((i) => i.remaining > 0),
            }
          : null,
      };
    }),
  }));

  return (
    <PropertiesWorkspace
      greetingName={greetingName}
      periodLabel={periodLabel}
      missingBank={missingBank}
      properties={properties}
      initialPropertyId={initialPropertyId}
      initialRoomId={initialRoomId}
    />
  );
}
