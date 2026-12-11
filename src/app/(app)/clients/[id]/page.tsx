import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/feedback";
import { ClientForm } from "@/components/clients/client-form";
import {
  Building2,
  Mail,
  Phone,
  Globe,
  FileText,
  Briefcase,
  CreditCard,
  MapPin,
  UserRound,
  Pencil,
} from "lucide-react";

export default async function ClientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const client = await prisma.client.findFirst({
    where: { id, organizationId: user.orgId },
    include: {
      projects: { orderBy: { updatedAt: "desc" }, take: 10 },
      quotations: { orderBy: { createdAt: "desc" }, take: 10 },
      invoices: { orderBy: { createdAt: "desc" }, take: 10 },
      _count: { select: { projects: true, quotations: true, invoices: true } },
    },
  });
  if (!client) notFound();

  const canEdit = hasPermission(user, PERMISSIONS.CLIENTS_UPDATE);

  return (
    <div>
      <PageHeader
        title={client.legalName}
        subtitle={client.companyName && client.companyName !== client.legalName ? client.companyName : `Client since ${new Date(client.createdAt).toLocaleDateString()}`}
        actions={
          <div className="flex items-center gap-3">
            <StatusBadge status={client.status} />
            {canEdit && (
              <details className="relative">
                <summary className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#1F2937] hover:bg-gray-50 cursor-pointer list-none">
                  <Pencil className="w-4 h-4" /> Edit
                </summary>
                <div className="absolute right-0 top-12 w-[720px] max-w-[90vw] z-20">
                  <ClientForm
                    initial={{
                      legalName: client.legalName,
                      companyName: client.companyName,
                      address: client.address,
                      billingAddress: client.billingAddress,
                      contactName: client.contactName,
                      email: client.email,
                      phone: client.phone,
                      gstin: client.gstin,
                      authorizedRepresentative: client.authorizedRepresentative,
                      designation: client.designation,
                      website: client.website,
                      notes: client.notes,
                    }}
                    clientId={client.id}
                    version={client.version}
                    submitLabel="Save Changes"
                  />
                </div>
              </details>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile card */}
        <Card>
          <CardHeader title="Profile" subtitle="Master data reused across all documents" />
          <CardBody className="space-y-4">
            <InfoRow icon={Building2} label="Legal Name" value={client.legalName} />
            <InfoRow icon={Building2} label="Company Name" value={client.companyName} />
            <InfoRow icon={MapPin} label="Address" value={client.address} />
            <InfoRow icon={MapPin} label="Billing Address" value={client.billingAddress ?? client.address} />
            <InfoRow icon={UserRound} label="Contact Person" value={client.contactName} />
            <InfoRow icon={Mail} label="Email" value={client.email} />
            <InfoRow icon={Phone} label="Phone" value={client.phone} />
            <InfoRow icon={UserRound} label="Authorized Representative" value={client.authorizedRepresentative} />
            <InfoRow icon={UserRound} label="Designation" value={client.designation} />
            <InfoRow icon={FileText} label="GSTIN" value={client.gstin ?? "—"} />
            <InfoRow icon={Globe} label="Website" value={client.website} />
          </CardBody>
        </Card>

        {/* Documents */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader
              title="Projects"
              subtitle={`${client._count.projects} total`}
              action={
                hasPermission(user, PERMISSIONS.PROJECTS_CREATE) ? (
                  <Link href={`/projects/new?clientId=${client.id}`} className="text-xs font-semibold text-[#0066FF]">
                    + New project
                  </Link>
                ) : undefined
              }
            />
            <div className="divide-y divide-gray-100">
              {client.projects.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No projects yet.</p>
              )}
              {client.projects.map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <Briefcase className="w-4 h-4 text-[#0066FF]" />
                    <div>
                      <p className="text-sm font-semibold text-[#1A1F3A]">{p.name}</p>
                      <p className="text-xs text-gray-500">{p.sowRef ?? "No SOW ref yet"}</p>
                    </div>
                  </div>
                  <StatusBadge status={p.status} />
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Quotations" subtitle={`${client._count.quotations} total`} />
            <div className="divide-y divide-gray-100">
              {client.quotations.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">
                  No quotations yet. Start the New Document wizard.
                </p>
              )}
              {client.quotations.map((q) => (
                <Link key={q.id} href={`/quotations/${q.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-[#0066FF]" />
                    <div>
                      <p className="text-sm font-semibold text-[#1A1F3A]">{q.number}</p>
                      <p className="text-xs text-gray-500">{new Date(q.quotationDate).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <StatusBadge status={q.status} />
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Invoices" subtitle={`${client._count.invoices} total`} />
            <div className="divide-y divide-gray-100">
              {client.invoices.length === 0 && (
                <p className="px-6 py-8 text-sm text-gray-400 text-center">No invoices yet.</p>
              )}
              {client.invoices.map((inv) => (
                <Link key={inv.id} href={`/invoices/${inv.id}`} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-4 h-4 text-[#0066FF]" />
                    <div>
                      <p className="text-sm font-semibold text-[#1A1F3A]">{inv.number}</p>
                      <p className="text-xs text-gray-500">{inv.milestoneName ?? "—"}</p>
                    </div>
                  </div>
                  <StatusBadge status={inv.status} />
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">{label}</p>
        <p className="text-sm text-[#1F2937] break-words">{value || "—"}</p>
      </div>
    </div>
  );
}
