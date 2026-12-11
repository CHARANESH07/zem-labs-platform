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

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.FINANCIAL_READ)) redirect("/invoices");
  const { id } = await params;

  const invoice = await prisma.invoice.findFirst({
    where: { id, client: { organizationId: user.orgId } },
    include: {
      client: true,
      project: true,
      items: { orderBy: { sort: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!invoice) notFound();

  const canGenerate = hasPermission(user, PERMISSIONS.DOCUMENTS_GENERATE);
  const paidPaise = invoice.payments.reduce((s, p) => s + p.amountPaise, 0);

  return (
    <div>
      <PageHeader
        title={invoice.number}
        subtitle={
          <span className="flex items-center gap-2">
            <StatusBadge status={invoice.status} />
            <span className="text-gray-500">{invoice.client.legalName}</span>
            {invoice.project && <Badge tone="navy">{invoice.project.name}</Badge>}
          </span>
        }
        actions={
          canGenerate ? (
            <Link
              href={`/wizard?type=invoice&projectId=${invoice.projectId ?? ""}&clientId=${invoice.clientId}`}
              className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
            >
              Generate PDF
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader title="Details" subtitle="Dates, terms and payment progress" />
          <CardBody className="space-y-3 text-sm">
            <Detail label="Invoice Date" value={new Date(invoice.invoiceDate).toLocaleDateString()} />
            <Detail label="Due Date" value={invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "—"} />
            <Detail label="Milestone" value={invoice.milestoneName || "—"} />
            <Detail label="Notes" value={invoice.notes || "—"} />
            <div className="pt-3 border-t border-gray-100">
              <Detail label="Paid to date" value={formatPaise(paidPaise)} />
              <Detail label="Balance" value={formatPaise(invoice.grandTotalPaise - paidPaise)} />
            </div>
          </CardBody>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader title="Line Items" subtitle={`${invoice.items.length} items`} />
            <div className="divide-y divide-gray-100">
              {invoice.items.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No items recorded.</p>
              )}
              {invoice.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between px-6 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A1F3A]">{it.description}</p>
                    <p className="text-xs text-gray-500">× {it.quantity} · {formatPaise(it.ratePaise)} each</p>
                  </div>
                  <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(it.amountPaise)}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 px-6 py-4 space-y-2">
              <TotalRow label="Subtotal" value={formatPaise(invoice.subtotalPaise)} />
              <TotalRow label="Discount" value={formatPaise(invoice.discountPaise)} />
              <TotalRow label="Tax" value={formatPaise(invoice.taxPaise)} />
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-sm font-bold text-[#1A1F3A]">Grand Total</span>
                <span className="text-lg font-bold text-[#1A1F3A]">{formatPaise(invoice.grandTotalPaise)}</span>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Payments against this invoice" subtitle={`${invoice.payments.length} recorded`} />
            <div className="divide-y divide-gray-100">
              {invoice.payments.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No payments recorded yet.</p>
              )}
              {invoice.payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-6 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(p.amountPaise)}</p>
                    <p className="text-xs text-gray-500">
                      {p.method} · {p.utr ? `UTR ${p.utr}` : "No UTR"} · {new Date(p.paymentDate).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusBadge status={p.id ? "PAID" : "PENDING"} />
                </div>
              ))}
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