import { notFound, redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { ProjectForm } from "@/components/projects/project-form";
import { PageHeader } from "@/components/ui/feedback";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.PROJECTS_UPDATE)) {
    redirect("/projects");
  }

  const { id } = await params;

  const [project, clients, services] = await Promise.all([
    prisma.project.findFirst({
      where: { id, client: { organizationId: user.orgId } },
      include: { services: { include: { service: true }, orderBy: { sort: "asc" } } },
    }),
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

  if (!project) notFound();

  const initial = {
    clientId: project.clientId,
    name: project.name,
    status: project.status,
    objective: project.objective,
    deliverables: project.deliverables,
    featuresIncluded: project.featuresIncluded,
    featuresExcluded: project.featuresExcluded,
    technology: project.technology,
    clientDependencies: project.clientDependencies,
    milestones: project.milestones,
    acceptanceCriteria: project.acceptanceCriteria,
    revisionAllowance: project.revisionAllowance,
    supportPeriod: project.supportPeriod,
    ipOwnership: project.ipOwnership,
    thirdPartyCosts: project.thirdPartyCosts,
    paymentSchedule: project.paymentSchedule,
    cancellationTerms: project.cancellationTerms,
    specialTerms: project.specialTerms,
    sowRef: project.sowRef,
  };

  const initialServices = project.services.map((s) => ({
    description: s.description,
    quantity: s.quantity,
    ratePaise: s.ratePaise,
    serviceId: s.serviceId ?? null,
  }));

  return (
    <div>
      <PageHeader
        title={`Edit Project: ${project.name}`}
        subtitle="Update scope, milestones or services. Changes apply to future document generations."
      />
      <ProjectForm
        clients={clients}
        services={services}
        initial={initial}
        initialServices={initialServices}
        projectId={project.id}
        version={project.version}
        submitLabel="Save Changes"
      />
    </div>
  );
}