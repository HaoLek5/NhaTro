import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ContractDetailClient } from "@/modules/contracts/components/ContractDetailClient";

export const metadata: Metadata = {
  title: "Chi tiết hợp đồng",
};

export default async function ContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const contract = await prisma.contract.findFirst({
    where: { id, ownerId: user.id },
    include: {
      room: { include: { property: { select: { name: true } } } },
      lease: { include: { tenant: { select: { fullName: true } } } },
    },
  });

  if (!contract) notFound();

  return (
    <ContractDetailClient
      contract={{
        id: contract.id,
        title: contract.title,
        verificationCode: contract.verificationCode,
        status: contract.status,
        renderedContent: contract.renderedContent,
        ownerSignatureData: contract.ownerSignatureData,
        ownerSignedAt: contract.ownerSignedAt?.toISOString() ?? null,
        tenantSignatureData: contract.tenantSignatureData,
        tenantSignedAt: contract.tenantSignedAt?.toISOString() ?? null,
        signToken: contract.signToken,
        signTokenExpiresAt: contract.signTokenExpiresAt?.toISOString() ?? null,
        ownerName: user.fullName,
        tenantName: contract.lease.tenant.fullName,
        roomCode: contract.room.code,
        propertyName: contract.room.property.name,
      }}
      appUrl={process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}
    />
  );
}
