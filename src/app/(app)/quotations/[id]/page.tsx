import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardBody } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/feedback";
import { formatPaise } from "@/lib/currency";

export const dynamic = "force-dynamic";

export default async function QuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.QUOTATIONS_READ)) redirect("/quotations");
  const { id } = await params;

  const quotation = await prisma.quotation.findFirst({
    where: { id, client: { organizationId: user.orgId } },
    include: {
      client: true,
      project: true,
      items: { orderBy: { sort: "asc" } },
    },
  });
  if (!quotation) notFound();

  const canGenerate = hasPermission(user, PERMISSIONS.DOCUMENTS_GENERATE);

  return (
    <div>
      <PageHeader
        title={quotation.number}
        subtitle={
          <span className="flex items-center gap-2">
            <StatusBadge status={quotation.status} />
            <span className="text-gray-500">{quotation.client.legalName}</span>
            {quotation.project && <Badge tone="navy">{quotation.project.name}</Badge>}
          </span>
        }
        actions={
          canGenerate ? (
            <Link
              href={`/wizard?type=quotation&projectId=${quotation.projectId ?? ""}&clientId=${quotation.clientId}`}
              className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
            >
              Generate PDF
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader title="Details" subtitle="Key dates and terms" />
          <CardBody className="space-y-3 text-sm">
            <Detail label="Date" value={new Date(quotation.quotationDate).toLocaleDateString()} />
            <Detail
              label="Valid Until"
              value={quotation.validUntil ? new Date(quotation.validUntil).toLocaleDateString() : "—"}
            />
            <Detail label="Payment Terms" value={quotation.paymentTerms || "—"} />
          </CardBody>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader title="Line Items" subtitle={`${quotation.items.length} items`} />
            <div className="divide-y divide-gray-100">
              {quotation.items.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No items recorded.</p>
              )}
              {quotation.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between px-6 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A1F3A]">{it.description}</p>
                    <p className="text-xs text-gray-500">
                      × {it.quantity} · {formatPaise(it.ratePaise)} each
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(it.amountPaise)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 px-6 py-4 space-y-2">
              <TotalRow label="Subtotal" value={formatPaise(quotation.subtotalPaise)} />
              <TotalRow label="Tax" value={formatPaise(quotation.taxPaise)} />
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-sm font-bold text-[#1A1F3A]">Total</span>
                <span className="text-lg font-bold text-[#1A1F3A]">{formatPaise(quotation.totalPaise)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
      <p className="text-[#1F2937] break-words">{value}</p>
    </div>
  );
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-semibold text-[#1A1F3A]">{value}</span>
    </div>
  );
}