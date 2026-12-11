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
import { Briefcase, Plus, ArrowRight, Building2, FileText, Layers } from "lucide-react";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { q, status } = await searchParams;
  const search = q?.trim() ?? "";
  const statusFilter = status ?? undefined;

  const projects = await prisma.project.findMany({
    where: {
      client: { organizationId: user.orgId },
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { sowRef: { contains: search } },
              { client: { legalName: { contains: search } } },
            ],
          }
        : {}),
    },
    include: {
      client: { select: { legalName: true, companyName: true } },
      services: { select: { amountPaise: true } },
      _count: { select: { quotations: true, invoices: true, payments: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 200,
  });

  const canCreate = hasPermission(user, PERMISSIONS.PROJECTS_CREATE);
  const canDelete = hasPermission(user, PERMISSIONS.PROJECTS_DELETE);

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Track all delivery work per client — scope, milestones, services and the documents tied to each project."
        actions={
          canCreate ? (
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
            >
              <Plus className="w-4 h-4" /> New Project
            </Link>
          ) : undefined
        }
      />

      <form method="get" className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <input
            name="q"
            defaultValue={search}
            placeholder="Search by project name, SOW ref or client…"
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
          <option value="ACTIVE">Active</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="COMPLETED">Completed</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <button
          type="submit"
          className="px-5 py-3 bg-[#1A1F3A] text-white text-sm font-semibold rounded-xl hover:bg-[#232a4d] transition-colors"
        >
          Filter
        </button>
      </form>

      {projects.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Briefcase className="w-10 h-10 mb-3" />
          <p className="text-sm">No projects found.</p>
          {canCreate && !search && !statusFilter && (
            <Link href="/projects/new" className="mt-3 text-sm font-semibold text-[#0066FF]">
              Create your first project
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => {
            const total = p.services.reduce((sum, s) => sum + s.amountPaise, 0);
            return (
              <Link key={p.id} href={`/projects/${p.id}`}>
                <Card className="p-5 hover:shadow-md transition-shadow h-full">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#1A1F3A]/5 flex items-center justify-center">
                      <Briefcase className="w-5 h-5 text-[#0066FF]" />
                    </div>
                    <div className="flex items-center gap-2">
                      {canDelete && p.status !== "ARCHIVED" && (
                        <DeleteButton endpoint={`/api/projects/${p.id}`} label="project" confirmMessage={`Archive project "${p.name}"? Its documents and history are kept for records.`} />
                      )}
                      <StatusBadge status={p.status} />
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-[#1A1F3A] mb-1">{p.name}</h3>
                  <p className="flex items-center gap-1.5 text-xs text-gray-500 mb-3">
                    <Building2 className="w-3.5 h-3.5 text-gray-400" />
                    {p.client.legalName}
                  </p>
                  <div className="space-y-1.5">
                    <p className="flex items-center justify-between text-xs text-gray-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-gray-400" />
                        {p._count.quotations} quotation{p._count.quotations === 1 ? "" : "s"}
                      </span>
                      <span className="font-semibold text-[#1A1F3A]">{formatPaise(total)}</span>
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                    <span className="text-xs text-gray-400">
                      {p.sowRef ? p.sowRef : `${p._count.invoices} invoice${p._count.invoices === 1 ? "" : "s"}`}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF]">
                      View project <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}