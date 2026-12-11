import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCurrentUser,
  hasPermission,
} from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { formatPaise } from "@/lib/currency";
import {
  Users,
  Briefcase,
  FileText,
  CheckCircle2,
  CreditCard,
  Banknote,
  ArrowRight,
  Building2,
  FilePlus2,
} from "lucide-react";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orgId = user.orgId;

  const [
    clientCount,
    projectCount,
    quotationCount,
    approvalCount,
    invoiceCount,
    paymentSum,
    recentQuotations,
    recentInvoices,
  ] = await Promise.all([
    prisma.client.count({ where: { organizationId: orgId } }),
    prisma.project.count({
      where: { client: { organizationId: orgId } },
    }),
    prisma.quotation.count({
      where: { client: { organizationId: orgId } },
    }),
    prisma.quotation.count({
      where: {
        client: { organizationId: orgId },
        status: { in: ["SUBMITTED", "PENDING_REVIEW"] },
      },
    }),
    prisma.invoice.count({
      where: { client: { organizationId: orgId } },
    }),
    prisma.payment.aggregate({
      where: { client: { organizationId: orgId } },
      _sum: { amountPaise: true },
    }),
    prisma.quotation.findMany({
      where: { client: { organizationId: orgId } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { client: true },
    }),
    prisma.invoice.findMany({
      where: { client: { organizationId: orgId } },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { client: true },
    }),
  ]);

  const canApprove = hasPermission(user, PERMISSIONS.APPROVAL_REVIEW);
  const canGenerate = hasPermission(user, PERMISSIONS.DOCUMENTS_GENERATE);
  const canFinance = hasPermission(user, PERMISSIONS.FINANCIAL_READ);

  const stats = [
    { label: "Clients", value: clientCount, icon: Users, href: "/clients", perm: true },
    { label: "Projects", value: projectCount, icon: Briefcase, href: "/projects", perm: true },
    { label: "Quotations", value: quotationCount, icon: FileText, href: "/quotations", perm: true },
    { label: "Awaiting Approval", value: approvalCount, icon: CheckCircle2, href: "/approvals", perm: canApprove },
    { label: "Invoices", value: invoiceCount, icon: CreditCard, href: "/invoices", perm: canFinance },
    { label: "Payments Received", value: formatPaise(paymentSum._sum.amountPaise ?? 0), icon: Banknote, href: "/payments", perm: canFinance },
  ].filter((s) => s.perm);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1F3A] tracking-tight">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {roleGreeting(user.role)} Here&apos;s what&apos;s happening across the platform.
          </p>
        </div>
        {canGenerate && (
          <Link
            href="/wizard"
            className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110 transition-all"
          >
            <FilePlus2 className="w-4 h-4" />
            New Document
          </Link>
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="p-5 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#0066FF] to-[#00A8FF] flex items-center justify-center text-white shadow">
                  <s.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    {s.label}
                  </p>
                  <p className="text-2xl font-bold text-[#1A1F3A]">{s.value}</p>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent quotations */}
        <Card>
          <CardHeader
            title="Recent Quotations"
            subtitle="Latest documents generated for clients"
            action={
              <Link href="/quotations" className="text-xs font-semibold text-[#0066FF] inline-flex items-center gap-1 hover:text-[#00A8FF]">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
          <div className="divide-y divide-gray-100">
            {recentQuotations.length === 0 && (
              <p className="px-6 py-10 text-sm text-gray-400 text-center">
                No quotations yet. Generate the first one from the New Document wizard.
              </p>
            )}
            {recentQuotations.map((q) => (
              <div key={q.id} className="flex items-center justify-between px-6 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1A1F3A] truncate">{q.client.legalName}</p>
                  <p className="text-xs text-gray-500">{q.number}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(q.totalPaise)}</span>
                  <StatusBadge status={q.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Recent invoices */}
        <Card>
          <CardHeader
            title="Recent Invoices"
            subtitle="Financial documents across projects"
            action={
              <Link href="/invoices" className="text-xs font-semibold text-[#0066FF] inline-flex items-center gap-1 hover:text-[#00A8FF]">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
          <div className="divide-y divide-gray-100">
            {recentInvoices.length === 0 && (
              <p className="px-6 py-10 text-sm text-gray-400 text-center">
                No invoices yet. Record payments and invoices from the financial workflow.
              </p>
            )}
            {recentInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between px-6 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1A1F3A] truncate">{inv.client.legalName}</p>
                  <p className="text-xs text-gray-500">{inv.number}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(inv.grandTotalPaise)}</span>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="mt-8">
        <div className="flex items-center gap-2 text-gray-400 mb-4">
          <Building2 className="w-4 h-4" />
          <span className="text-[10px] uppercase font-bold tracking-widest">Quick Actions</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Create Client", href: "/clients/new", perm: true },
            { label: "Create Project", href: "/projects/new", perm: hasPermission(user, PERMISSIONS.PROJECTS_CREATE) },
            { label: "Start Document Wizard", href: "/wizard", perm: canGenerate },
            { label: "Review Approvals", href: "/approvals", perm: canApprove },
          ]
            .filter((a) => a.perm)
            .map((a) => (
              <Link
                key={a.label}
                href={a.href}
                className="bg-white border border-gray-200 rounded-xl px-4 py-4 text-sm font-semibold text-[#1F2937] hover:border-[#0066FF] hover:text-[#0066FF] transition-all"
              >
                {a.label}
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}

function roleGreeting(role: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Full platform oversight is at your command.";
    case "ADMIN":
      return "Operations, approvals and templates are ready.";
    case "PROJECT_MANAGER":
      return "Your projects, quotations and documents are ready.";
    case "ACCOUNTS":
      return "Financial operations are at your fingertips.";
    case "STAFF":
      return "Your workspace is ready.";
    default:
      return "Read-only view of the platform is active.";
  }
}
