import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  AppointmentsClient,
  type SerializedAppointment,
} from "@/modules/listings/components/AppointmentsClient";

export const metadata: Metadata = {
  title: "Lịch hẹn xem phòng",
};

export default async function AppointmentsPage() {
  const user = await requireUser();

  const raw = await prisma.viewingAppointment.findMany({
    where: { ownerId: user.id },
    include: {
      room: { select: { code: true } },
      property: { select: { name: true } },
    },
    orderBy: [{ status: "asc" }, { scheduledAt: "asc" }],
  });

  const appointments: SerializedAppointment[] = raw.map((a) => ({
    id: a.id,
    roomCode: a.room.code,
    propertyName: a.property.name,
    visitorName: a.visitorName,
    visitorPhone: a.visitorPhone,
    scheduledAt: a.scheduledAt.toISOString(),
    note: a.note,
    status: a.status,
  }));

  return <AppointmentsClient appointments={appointments} />;
}
