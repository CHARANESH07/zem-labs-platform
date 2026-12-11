import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardBody } from "@/components/ui/card";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/feedback";
import { formatPaise } from "@/lib/currency";
import { Pencil } from "lucide-react";

function parseMilestones(raw: string | null): Array<{ name: string; due?: string; amountPaise?: number; status?: string }> {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const project = await prisma.project.findFirst({
    where: { id, client: { organizationId: user.orgId } },
    include: {
      client: true,
      services: { include: { service: true }, orderBy: { sort: "asc" } },
      quotations: { orderBy: { createdAt: "desc" }, take: 10 },
      agreements: { orderBy: { createdAt: "desc" }, take: 10 },
      invoices: { orderBy: { createdAt: "desc" }, take: 10 },
      payments: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!project) notFound();

  const canGenerate = hasPermission(user, PERMISSIONS.DOCUMENTS_GENERATE);
  const canUpdate = hasPermission(user, PERMISSIONS.PROJECTS_UPDATE);
  const milestones = parseMilestones(project.milestones);
  const totalPaise = project.services.reduce((s, x) => s + x.amountPaise, 0);
  const paidPaise = project.payments.reduce((s, p) => s + p.amountPaise, 0);

  return (
    <div>
      <PageHeader
        title={project.name}
        subtitle={
          <span className="flex items-center gap-2">
            <StatusBadge status={project.status} />
            <span className="text-gray-500">{project.client.legalName}</span>
            {project.sowRef && <Badge tone="navy">SOW: {project.sowRef}</Badge>}
          </span>
        }
        actions={
          <span className="flex items-center gap-3">
            {canUpdate && (
              <Link
                href={`/projects/${project.id}/edit`}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1F3A] hover:bg-gray-50"
              >
                <Pencil className="w-4 h-4" /> Edit
              </Link>
            )}
            {canGenerate && (
              <Link
                href={`/wizard?projectId=${project.id}&clientId=${project.clientId}`}
                className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
              >
                Generate Document
              </Link>
            )}
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader title="Overview" subtitle="Key commercial figures" />
          <CardBody className="space-y-4">
            <StatBlock label="Total Scope" value={formatPaise(totalPaise)} />
            <StatBlock label="Received" value={formatPaise(paidPaise)} />
            <StatBlock label="Outstanding" value={formatPaise(totalPaise - paidPaise)} />
            <StatBlock label="Technology" value={project.technology || "—"} />
          </CardBody>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader title="Objective & Deliverables" subtitle="What this project is expected to produce" />
            <CardBody className="space-y-4 text-sm text-gray-600">
              <p>{project.objective || "No objective defined."}</p>
              <p className="whitespace-pre-line">{project.deliverables || "No deliverables listed."}</p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Services / Line Items" subtitle="Drives quotation, invoice and SOW values" />
            <div className="divide-y divide-gray-100">
              {project.services.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No line items yet.</p>
              )}
              {project.services.map((s) => (
                <div key={s.id} className="flex items-center justify-between px-6 py-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1A1F3A]">{s.description}</p>
                    <p className="text-xs text-gray-500">× {s.quantity} · {formatPaise(s.ratePaise)} each</p>
                  </div>
                  <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(s.amountPaise)}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Milestones" subtitle="Scheduled delivery phases" />
            <div className="divide-y divide-gray-100">
              {milestones.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No milestones defined.</p>
              )}
              {milestones.map((m, i) => (
                <div key={i} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1A1F3A]">{m.name}</p>
                    <p className="text-xs text-gray-500">{m.due ?? "No due date"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(m.amountPaise ?? 0)}</span>
                    {m.status && <StatusBadge status={m.status} />}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader title="Quotations" subtitle={`${project.quotations.length} total`} />
              <div className="divide-y divide-gray-100">
                {project.quotations.length === 0 && <p className="px-6 py-6 text-sm text-gray-400 text-center">None yet.</p>}
                {project.quotations.map((q) => (
                  <Link key={q.id} href={`/quotations/${q.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                    <div>
                      <p className="text-sm font-semibold text-[#1A1F3A]">{q.number}</p>
                      <p className="text-xs text-gray-500">{formatPaise(q.totalPaise)}</p>
                    </div>
                    <StatusBadge status={q.status} />
                  </Link>
                ))}
              </div>
            </Card>
            <Card>
              <CardHeader title="Invoices" subtitle={`${project.invoices.length} total`} />
              <div className="divide-y divide-gray-100">
                {project.invoices.length === 0 && <p className="px-6 py-6 text-sm text-gray-400 text-center">None yet.</p>}
                {project.invoices.map((inv) => (
                  <Link key={inv.id} href={`/invoices/${inv.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                    <div>
                      <p className="text-sm font-semibold text-[#1A1F3A]">{inv.number}</p>
                      <p className="text-xs text-gray-500">{formatPaise(inv.grandTotalPaise)}</p>
                    </div>
                    <StatusBadge status={inv.status} />
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
      <p className="text-lg font-bold text-[#1A1F3A]">{value}</p>
    </div>
  );
}