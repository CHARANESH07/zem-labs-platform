import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { ProjectForm } from "@/components/projects/project-form";
import { PageHeader } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.PROJECTS_CREATE)) {
    redirect("/projects");
  }

  const { clientId } = await searchParams;
  const [clients, services] = await Promise.all([
    prisma.client.findMany({
      where: { organizationId: user.orgId, status: "ACTIVE" },
      select: { id: true, legalName: true },
      orderBy: { legalName: "asc" },
    }),
    prisma.service.findMany({
      where: { organizationId: user.orgId, isActive: true },
      select: { id: true, name: true, unit: true, defaultRatePaise: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div>
      <PageHeader
        title="Create Project"
        subtitle="Capture the project scope, milestones and services — the same structured data drives quotations, agreements, SOWs and invoices."
      />
      <ProjectForm clients={clients} services={services} />
    </div>
  );
}