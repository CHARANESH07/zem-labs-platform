import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import DocumentWizard from "@/components/wizard/document-wizard";

export const dynamic = "force-dynamic";

export default async function WizardPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string; projectId?: string; clientId?: string; type?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.DOCUMENTS_GENERATE)) {
    redirect("/dashboard");
  }

  const params = await searchParams;

  const [clients, projects] = await Promise.all([
    prisma.client.findMany({
      where: { organizationId: user.orgId },
      select: { id: true, legalName: true, email: true, status: true },
      orderBy: { legalName: "asc" },
    }),
    prisma.project.findMany({
      where: { client: { organizationId: user.orgId } },
      select: {
        id: true,
        name: true,
        clientId: true,
        status: true,
        services: { select: { amountPaise: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return (
    <DocumentWizard
      clients={clients}
      projects={projects}
      initial={{
        step: params.step,
        projectId: params.projectId,
        clientId: params.clientId,
        type: params.type,
      }}
    />
  );
}