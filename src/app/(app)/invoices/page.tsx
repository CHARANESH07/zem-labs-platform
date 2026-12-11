import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/feedback";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/ui/delete-button";
import { formatPaise } from "@/lib/currency";
import { CreditCard, ArrowRight, Building2, Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.FINANCIAL_READ)) redirect("/dashboard");

  const { q, status } = await searchParams;
  const search = q?.trim() ?? "";
  const statusFilter = status ?? undefined;

  const invoices = await prisma.invoice.findMany({
    where: {
      client: { organizationId: user.orgId },
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search
        ? {
            OR: [
              { number: { contains: search } },
              { client: { legalName: { contains: search } } },
            ],
          }
        : {}),
    },
    include: {
      client: { select: { legalName: true } },
      project: { select: { name: true } },
      _count: { select: { payments: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const canGenerate = hasPermission(user, PERMISSIONS.DOCUMENTS_GENERATE);
  const canDelete = hasPermission(user, PERMISSIONS.INVOICES_DELETE);

  return (
    <div>
      <PageHeader
        title="Invoices"
        subtitle="Milestone bills raised against projects. Track payment status and generate invoice PDFs from the wizard."
        actions={
          canGenerate ? (
            <Link
              href="/wizard?type=invoice"
              className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
            >
              <Plus className="w-4 h-4" /> New Invoice
            </Link>
          ) : undefined
        }
      />

      <form method="get" className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <input
            name="q"
            defaultValue={search}
            placeholder="Search by invoice number…"
            className="w-full pl-4 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0066FF] focus:ring-4 focus:ring-blue-500/5"
          />
        </div>
        <select
          name="status"
          defaultValue={statusFilter ?? ""}
          className="px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0066FF]"
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="PENDING_REVIEW">Pending Review</option>
          <option value="APPROVED">Approved</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="PAID">Paid</option>
          <option value="OVERDUE">Overdue</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <button
          type="submit"
          className="px-5 py-3 bg-[#1A1F3A] text-white text-sm font-semibold rounded-xl hover:bg-[#232a4d] transition-colors"
        >
          Filter
        </button>
      </form>

      {invoices.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-20 text-gray-400">
          <CreditCard className="w-10 h-10 mb-3" />
          <p className="text-sm">No invoices found.</p>
          {canGenerate && !search && !statusFilter && (
            <Link href="/wizard?type=invoice" className="mt-3 text-sm font-semibold text-[#0066FF]">
              Raise your first invoice
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {invoices.map((inv) => (
            <Link key={inv.id} href={`/invoices/${inv.id}`}>
              <Card className="p-5 hover:shadow-md transition-shadow h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#1A1F3A]/5 flex items-center justify-center">
                    <CreditCard className="w-5 h-5 text-[#0066FF]" />
                  </div>
                  <div className="flex items-center gap-2">
                    {canDelete && inv.status !== "CANCELLED" && (
                      <DeleteButton endpoint={`/api/invoices/${inv.id}`} label="invoice" confirmMessage={`Cancel invoice ${inv.number}? It will be removed from active views.`} />
                    )}
                    <StatusBadge status={inv.status} />
                  </div>
                </div>
                <h3 className="text-sm font-bold text-[#1A1F3A] mb-1">{inv.number}</h3>
                <p className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                  <Building2 className="w-3.5 h-3.5 text-gray-400" />
                  {inv.client.legalName}
                  {inv.milestoneName ? ` · ${inv.milestoneName}` : ""}
                </p>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                  <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(inv.grandTotalPaise)}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF]">
                    View <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}