import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  IssuesClient,
  type SerializedIssue,
} from "@/modules/issues/components/IssuesClient";

export const metadata: Metadata = {
  title: "Sự cố",
};

export default async function IssuesPage() {
  const user = await requireUser();

  const [rawIssues, rawRooms] = await Promise.all([
    prisma.issue.findMany({
      where: { ownerId: user.id },
      include: {
        room: { select: { code: true } },
        property: { select: { name: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    prisma.room.findMany({
      where: {
        deletedAt: null,
        property: { ownerId: user.id, deletedAt: null },
      },
      include: { property: { select: { name: true } } },
      orderBy: [{ property: { name: "asc" } }, { code: "asc" }],
    }),
  ]);

  const issues: SerializedIssue[] = rawIssues.map((i) => ({
    id: i.id,
    roomCode: i.room.code,
    propertyName: i.property.name,
    reportedSource: i.reportedSource,
    reporterName: i.reporterName,
    description: i.description,
    status: i.status,
    createdAt: i.createdAt.toISOString(),
    resolvedAt: i.resolvedAt ? i.resolvedAt.toISOString() : null,
  }));

  const rooms = rawRooms.map((r) => ({
    id: r.id,
    code: r.code,
    propertyName: r.property.name,
  }));

  return <IssuesClient issues={issues} rooms={rooms} />;
}
