import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPaise } from "@/lib/currency";
import { Tag, Plus } from "lucide-react";
import { ServiceForm } from "@/components/services/service-form";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const canManage = hasPermission(user, PERMISSIONS.SERVICES_MANAGE);

  const [services, categories] = await Promise.all([
    prisma.service.findMany({
      where: { organizationId: user.orgId },
      include: { category: true, _count: { select: { projects: true } } },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    }),
    prisma.serviceCategory.findMany({
      where: { organizationId: user.orgId },
      include: { _count: { select: { services: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const byCategory = categories.map((c) => ({
    ...c,
    services: services.filter((s) => s.categoryId === c.id),
  }));
  const uncategorized = services.filter((s) => !s.categoryId);

  return (
    <div>
      <PageHeader
        title="Services & Pricing"
        subtitle="The services catalogue used to build line items on quotations, invoices and SOWs. Configure standard rates here so documents stay consistent."
        actions={
          canManage ? (
            <details className="relative">
              <summary className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110 cursor-pointer list-none">
                <Plus className="w-4 h-4" /> Add Service
              </summary>
              <div className="absolute right-0 top-12 w-[440px] max-w-[90vw] z-20">
                <ServiceForm categories={categories} />
              </div>
            </details>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {byCategory.map((c) => (
            <Card key={c.id}>
              <CardHeader
                title={c.name}
                subtitle={`${c.services.length} service${c.services.length === 1 ? "" : "s"}`}
              />
              <ServiceRows services={c.services} />
            </Card>
          ))}
          {uncategorized.length > 0 && (
            <Card>
              <CardHeader title="Uncategorized" subtitle={`${uncategorized.length} service${uncategorized.length === 1 ? "" : "s"}`} />
              <ServiceRows services={uncategorized} />
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="How rates are used" subtitle="Defaults you can override per project" />
            <div className="px-6 py-5 space-y-4 text-sm text-gray-600">
              <p>Each project records its own line items with a description, quantity and rate. Adding a service here just makes that faster:</p>
              <ul className="space-y-2 text-xs text-gray-500 list-disc pl-4">
                <li>Default rates pre-fill the rate on new line items.</li>
                <li>Rates are stored in paise — no floating point drift.</li>
                <li>Quotations and invoices reference the same catalogue for consistent billing.</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ServiceRows({ services }: { services: Array<{ id: string; name: string; unit: string | null; defaultRatePaise: number | null; isActive: boolean; description: string | null }> }) {
  if (services.length === 0) {
    return <p className="px-6 py-8 text-sm text-gray-400 text-center">No services in this category.</p>;
  }
  return (
    <div className="divide-y divide-gray-100">
      {services.map((s) => (
        <div key={s.id} className="flex items-center justify-between px-6 py-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#1A1F3A]">
              <Tag className="w-3.5 h-3.5 text-[#0066FF]" />
              {s.name}
              {!s.isActive && <Badge tone="gray">Inactive</Badge>}
            </p>
            {s.description && <p className="text-xs text-gray-500 mt-0.5">{s.description}</p>}
            <p className="text-[11px] text-gray-400 mt-1 capitalize">{s.unit ?? "milestone"}</p>
          </div>
          <span className="text-sm font-semibold text-[#1A1F3A]">{formatPaise(s.defaultRatePaise ?? 0)}</span>
        </div>
      ))}
    </div>
  );
}