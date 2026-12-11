import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/feedback";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/ui/delete-button";
import { FileText, ArrowRight, Download, Plus } from "lucide-react";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  documentType: string;
  documentNumber: string;
  version: number;
  status: string;
  createdAt: string;
  clientName?: string;
  hasFile: boolean;
};

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.DOCUMENTS_READ)) redirect("/dashboard");

  const { q, type } = await searchParams;
  const search = q?.trim() ?? "";
  const typeFilter = type ?? undefined;

  const docs = await prisma.document.findMany({
    where: {
      ...(typeFilter ? { documentType: typeFilter } : {}),
      ...(search ? { documentNumber: { contains: search } } : {}),
      createdBy: user.userId,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const canGenerate = hasPermission(user, PERMISSIONS.DOCUMENTS_GENERATE);
  const canDownload = hasPermission(user, PERMISSIONS.DOCUMENTS_DOWNLOAD);
  const canDelete = hasPermission(user, PERMISSIONS.DOCUMENTS_DELETE);

  // Resolve client names from the payload snapshot where available.
  const createdByAll = await prisma.user.findMany({ select: { id: true, name: true } });
  const creatorById = new Map(createdByAll.map((u) => [u.id, u.name]));
  const projectIds = [...new Set(docs.map((d) => {
    try { return (JSON.parse(d.data ?? "{}") as { projectId?: string }).projectId ?? ""; } catch { return ""; }
  }).filter(Boolean))];
  const projects = await prisma.project.findMany({
    where: { id: { in: projectIds } },
    select: { id: true, client: { select: { legalName: true } } },
  });
  const clientNameByProject = new Map(projects.map((p) => [p.id, p.client.legalName]));

  const rows: Row[] = docs.map((d) => {
    let projectId = "";
    try { projectId = (JSON.parse(d.data ?? "{}") as { projectId?: string }).projectId ?? ""; } catch {}
    return {
      id: d.id,
      documentType: d.documentType,
      documentNumber: d.documentNumber,
      version: d.version,
      status: d.status,
      createdAt: d.createdAt.toISOString(),
      clientName: clientNameByProject.get(projectId),
      hasFile: Boolean(d.storagePath),
    };
  });

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle="Every generated PDF with its version, status and checksum. Download or open details for each one."
        actions={
          canGenerate ? (
            <Link
              href="/wizard"
              className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
            >
              <Plus className="w-4 h-4" /> Generate Document
            </Link>
          ) : undefined
        }
      />

      <form method="get" className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <input
            name="q"
            defaultValue={search}
            placeholder="Search by document number…"
            className="w-full pl-4 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0066FF] focus:ring-4 focus:ring-blue-500/5"
          />
        </div>
        <select
          name="type"
          defaultValue={typeFilter ?? ""}
          className="px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0066FF]"
        >
          <option value="">All types</option>
          <option value="QUOTATION">Quotation</option>
          <option value="AGREEMENT">Agreement</option>
          <option value="SOW">SOW</option>
          <option value="INVOICE">Invoice</option>
          <option value="RECEIPT">Receipt</option>
          <option value="PACK">Pack</option>
        </select>
        <button
          type="submit"
          className="px-5 py-3 bg-[#1A1F3A] text-white text-sm font-semibold rounded-xl hover:bg-[#232a4d] transition-colors"
        >
          Filter
        </button>
      </form>

      {rows.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-20 text-gray-400">
          <FileText className="w-10 h-10 mb-3" />
          <p className="text-sm">No documents found.</p>
          {canGenerate && !search && !typeFilter && (
            <Link href="/wizard" className="mt-3 text-sm font-semibold text-[#0066FF]">
              Generate your first document
            </Link>
          )}
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  {["Document", "Client", "Type", "Version", "Created", "Status", ""].map((h, i) => (
                    <th key={i} className="text-left px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <Link href={`/documents/${d.id}`} className="text-[#1A1F3A] font-semibold hover:text-[#0066FF]">
                        {d.documentNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-4 text-gray-600">{d.clientName ?? creatorById.get(user.userId) ?? "—"}</td>
                    <td className="px-5 py-4 text-gray-600 uppercase text-xs">{d.documentType}</td>
                    <td className="px-5 py-4 text-gray-600">v{d.version}</td>
                    <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{new Date(d.createdAt).toLocaleDateString()}</td>
                    <td className="px-5 py-4"><StatusBadge status={d.status} /></td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {canDownload && d.hasFile && d.status === "GENERATED" && (
                          <Link href={`/api/documents/${d.id}/download`} className="text-[#0066FF] hover:text-[#00A8FF]" title="Download">
                            <Download className="w-4 h-4" />
                          </Link>
                        )}
                        {canDelete && d.status !== "CANCELLED" && (
                          <DeleteButton
                            endpoint={`/api/documents/${d.id}`}
                            label="document"
                            confirmMessage={`Cancel document ${d.documentNumber}? It will be removed from active views.`}
                          />
                        )}
                        <Link href={`/documents/${d.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF]">
                          Open <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}