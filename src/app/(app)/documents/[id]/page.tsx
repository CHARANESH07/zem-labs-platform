import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.DOCUMENTS_READ)) redirect("/documents");
  const { id } = await params;

  const doc = await prisma.document.findUnique({
    where: { id },
    include: { versions: { orderBy: { version: "desc" } } },
  });
  if (!doc) notFound();
  if (doc.createdBy && doc.createdBy !== user.userId) redirect("/documents");

  const canDownload = hasPermission(user, PERMISSIONS.DOCUMENTS_DOWNLOAD);
  const snapshot = (() => {
    try { return JSON.parse(doc.data ?? "{}") as Record<string, unknown>; } catch { return {}; }
  })();

  return (
    <div>
      <PageHeader
        title={doc.documentNumber}
        subtitle={
          <span className="flex items-center gap-2">
            <StatusBadge status={doc.status} />
            <span className="text-gray-500 uppercase text-xs">{doc.documentType} · v{doc.version}</span>
          </span>
        }
        actions={
          canDownload && doc.status === "GENERATED" && doc.storagePath ? (
            <Link href={`/api/documents/${doc.id}/download`} className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110">
              <Download className="w-4 h-4" /> Download PDF
            </Link>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader title="Record" subtitle="Integrity metadata" />
          <CardBody className="space-y-3 text-sm">
            <Detail label="Created" value={new Date(doc.createdAt).toLocaleString()} />
            <Detail label="Template Version" value={doc.templateVersion ?? "—"} />
            <Detail label="Checksum" value={doc.checksum ? doc.checksum.slice(0, 24) + "…" : "—"} mono />
            <Detail label="Storage Path" value={doc.storagePath || "—"} mono />
          </CardBody>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader title="Generation Snapshot" subtitle="The data used to produce this version" />
            <CardBody>
              <pre className="text-xs text-gray-600 whitespace-pre-wrap break-words bg-[#F8FAFC] border border-gray-100 rounded-xl p-4 max-h-96 overflow-y-auto">
                {JSON.stringify(snapshot, null, 2)}
              </pre>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Version History" subtitle={`${doc.versions.length + 1} recorded version(s)`} />
            <div className="divide-y divide-gray-100">
              <VersionRow version={doc.version} createdAt={doc.createdAt.toISOString()} templateVersion={doc.templateVersion} current />
              {doc.versions.map((v) => (
                <VersionRow key={v.id} version={v.version} createdAt={v.createdAt.toISOString()} templateVersion={v.templateVersion} />
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
      <p className={`text-[#1F2937] break-words ${mono ? "font-mono text-xs" : ""}`}>{value}</p>
    </div>
  );
}

function VersionRow({
  version,
  createdAt,
  templateVersion,
  current,
}: {
  version: number;
  createdAt: string;
  templateVersion: string | null;
  current?: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-6 py-4">
      <div className="flex items-center gap-3">
        <span className="w-8 h-8 rounded-lg bg-[#1A1F3A]/5 flex items-center justify-center text-xs font-bold text-[#1A1F3A]">
          v{version}
        </span>
        <div>
          <p className="text-sm font-semibold text-[#1A1F3A]">
            {current ? "Current version" : "Historical version"}
          </p>
          <p className="text-xs text-gray-500">
            {new Date(createdAt).toLocaleString()} · template {templateVersion ?? "—"}
          </p>
        </div>
      </div>
      {current && <StatusBadge status="GENERATED" />}
    </div>
  );
}