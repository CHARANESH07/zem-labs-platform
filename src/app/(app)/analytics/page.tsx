import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardHeader, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { formatPaise } from "@/lib/currency";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.ANALYTICS_READ)) redirect("/dashboard");

  const orgWhere = { client: { organizationId: user.orgId } };

  const [
    clientCount,
    projectCount,
    quotationAgg,
    approvedQuotations,
    invoiceAgg,
    paymentAgg,
    topClients,
    projectByStatus,
    invoicesByStatus,
  ] = await Promise.all([
    prisma.client.count({ where: { organizationId: user.orgId } }),
    prisma.project.count({ where: orgWhere }),
    prisma.quotation.aggregate({
      where: { client: { organizationId: user.orgId } },
      _count: true,
      _sum: { totalPaise: true },
    }),
    prisma.quotation.count({
      where: { client: { organizationId: user.orgId }, status: "APPROVED" },
    }),
    prisma.invoice.aggregate({
      where: orgWhere,
      _count: true,
      _sum: { grandTotalPaise: true },
    }),
    prisma.payment.aggregate({
      where: orgWhere,
      _count: true,
      _sum: { amountPaise: true },
    }),
    prisma.client.findMany({
      where: { organizationId: user.orgId },
      include: {
        _count: { select: { quotations: true, invoices: true, payments: true } },
        payments: { select: { amountPaise: true } },
      },
      orderBy: { createdAt: "asc" },
      take: 10,
    }),
    prisma.project.groupBy({
      by: ["status"],
      where: orgWhere,
      _count: true,
    }),
    prisma.invoice.groupBy({
      by: ["status"],
      where: orgWhere,
      _count: true,
      _sum: { grandTotalPaise: true },
    }),
  ]);

  const totalQuoted = quotationAgg._sum.totalPaise ?? 0;
  const totalInvoiced = invoiceAgg._sum.grandTotalPaise ?? 0;
  const totalReceived = paymentAgg._sum.amountPaise ?? 0;
  const averageQuotation = quotationAgg._count ? Math.round(totalQuoted / quotationAgg._count) : 0;
  const collectionRate = (totalInvoiced > 0 ? Math.round((totalReceived / totalInvoiced) * 100) : 0);
  const bestClient = [...topClients].sort((a, b) => {
    const aPaid = a.payments.reduce((s, p) => s + p.amountPaise, 0);
    const bPaid = b.payments.reduce((s, p) => s + p.amountPaise, 0);
    return bPaid - aPaid;
  })[0];

  const stats = [
    { label: "Total Quoted", value: formatPaise(totalQuoted) },
    { label: "Total Invoiced", value: formatPaise(totalInvoiced) },
    { label: "Total Received", value: formatPaise(totalReceived) },
    { label: "Collection Rate", value: `${collectionRate}%` },
  ];

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Business overview across the whole portfolio — pipeline, billing and collections." />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{s.label}</p>
            <p className="mt-1 text-2xl font-bold text-[#1A1F3A]">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Portfolio"
            subtitle={`${clientCount} clients · ${projectCount} projects · ${quotationAgg._count} quotations · ${invoiceAgg._count} invoices · ${paymentAgg._count} payments · ${approvedQuotations} approved quotations`}
          />
          <CardBody className="space-y-3">
            <Breakdown label="Projects by status" groups={projectByStatus.map((g) => ({ key: g.status, count: g._count }))} />
            <Breakdown label="Invoices by status (billed value)" groups={invoicesByStatus.map((g) => ({ key: g.status, count: g._count, value: g._sum.grandTotalPaise ?? 0 }))} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Top Clients" subtitle="Ranked by payments received" />
          <div className="divide-y divide-gray-100">
            {topClients.length === 0 && <p className="px-6 py-10 text-sm text-gray-400 text-center">No clients yet.</p>}
            {[...topClients]
              .sort((a, b) => {
                const aPaid = a.payments.reduce((s, p) => s + p.amountPaise, 0);
                const bPaid = b.payments.reduce((s, p) => s + p.amountPaise, 0);
                return bPaid - aPaid;
              })
              .map((c, i) => {
                const paid = c.payments.reduce((s, p) => s + p.amountPaise, 0);
                return (
                  <div key={c.id} className="flex items-center justify-between px-6 py-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-[#1A1F3A]/5 flex items-center justify-center text-xs font-bold text-[#1A1F3A]">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1A1F3A] truncate">{c.legalName}</p>
                        <p className="text-xs text-gray-500">
                          {c._count.quotations} quot. · {c._count.invoices} invoices
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(paid)}</span>
                  </div>
                );
              })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Performance" subtitle="Pipeline health signals" />
          <CardBody className="space-y-4">
            <Metric label="Average quotation value" value={formatPaise(averageQuotation)} />
            <Metric label="Outstanding receivables" value={formatPaise(totalInvoiced - totalReceived)} />
            <Metric label="Best paying client" value={bestClient?.legalName ?? "—"} />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function Breakdown({
  label,
  groups,
}: {
  label: string;
  groups: Array<{ key: string; count: number; value?: number }>;
}) {
  const total = groups.reduce((s, g) => s + g.count, 0);
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">{label}</p>
      {groups.length === 0 && <p className="text-xs text-gray-400">No data.</p>}
      <div className="space-y-2">
        {groups.map((g) => {
          const pct = total ? Math.round((g.count / total) * 100) : 0;
          return (
            <div key={g.key}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-gray-500">{g.key}</span>
                <span className="text-gray-600 font-semibold">
                  {g.value !== undefined ? `${g.count} · ${formatPaise(g.value)}` : g.count}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-[#0066FF] to-[#00A8FF]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-sm font-bold text-[#1A1F3A]">{value}</p>
    </div>
  );
}