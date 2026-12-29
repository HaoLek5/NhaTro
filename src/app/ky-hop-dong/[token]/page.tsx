import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, FileSignature } from "lucide-react";
import { prisma } from "@/lib/db";
import { TenantSignClient } from "@/modules/contracts/components/TenantSignClient";

export const metadata: Metadata = {
  title: "Ký hợp đồng điện tử",
};

export default async function PublicContractSignPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const contract = await prisma.contract.findUnique({
    where: { signToken: token },
    include: {
      owner: { select: { fullName: true } },
      lease: {
        include: { tenant: { select: { fullName: true, cccdNumber: true } } },
      },
    },
  });

  if (!contract || contract.status === "cancelled") {
    notFound();
  }

  const requireCccdLast4 =
    (contract.lease.tenant.cccdNumber ?? "").replace(/\D/g, "").length >= 4;

  return (
    <main className="min-h-screen bg-[#f4f6f8] px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="rounded-2xl bg-emerald-600 px-6 py-5 text-white">
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-100">
            <FileSignature className="h-4 w-4" />
            Hợp đồng điện tử · Mã xác thực: {contract.verificationCode}
          </p>
          <h1 className="mt-1 text-xl font-bold">{contract.title}</h1>
        </div>

        <article className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="whitespace-pre-line text-sm leading-relaxed text-gray-800">
            {contract.renderedContent}
          </div>

          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-gray-200 pt-6 text-center text-xs">
            <div>
              <p className="font-bold uppercase text-gray-900">BÊN A</p>
              <div className="my-3 flex h-24 items-center justify-center">
                {contract.ownerSignatureData ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={contract.ownerSignatureData}
                    alt="Chữ ký Bên A"
                    className="max-h-20 object-contain"
                  />
                ) : (
                  <span className="italic text-gray-400">(Chưa ký)</span>
                )}
              </div>
              <p className="font-semibold text-gray-900">
                {contract.owner.fullName}
              </p>
            </div>

            <div>
              <p className="font-bold uppercase text-gray-900">BÊN B</p>
              <div className="my-3 flex h-24 items-center justify-center">
                {contract.tenantSignatureData ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={contract.tenantSignatureData}
                    alt="Chữ ký Bên B"
                    className="max-h-20 object-contain"
                  />
                ) : (
                  <span className="italic text-gray-400">(Chờ bạn ký bên dưới)</span>
                )}
              </div>
              <p className="font-semibold text-gray-900">
                {contract.lease.tenant.fullName}
              </p>
            </div>
          </div>
        </article>

        {contract.status === "signed" ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-bold text-emerald-800">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Hợp đồng này đã được hai bên ký hoàn tất!
          </div>
        ) : contract.status === "pending_signature" ? (
          <TenantSignClient
            token={token}
            requireCccdLast4={requireCccdLast4}
            tenantName={contract.lease.tenant.fullName}
          />
        ) : null}
      </div>
    </main>
  );
}
