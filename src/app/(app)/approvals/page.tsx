import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/feedback";
import { ApprovalsList } from "@/components/approvals/approvals-list";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.APPROVAL_REVIEW)) redirect("/dashboard");

  const [quotations, agreements, invoices] = await Promise.all([
    prisma.quotation.findMany({
      where: {
        client: { organizationId: user.orgId },
        status: { in: ["SUBMITTED", "PENDING_REVIEW"] },
      },
      include: { client: { select: { legalName: true } } },
      orderBy: { updatedAt: "asc" },
      take: 100,
    }),
    prisma.agreement.findMany({
      where: {
        client: { organizationId: user.orgId },
        status: { in: ["SUBMITTED", "PENDING_REVIEW"] },
      },
      include: { client: { select: { legalName: true } } },
      orderBy: { updatedAt: "asc" },
      take: 100,
    }),
    prisma.invoice.findMany({
      where: {
        client: { organizationId: user.orgId },
        status: { in: ["SUBMITTED", "PENDING_REVIEW"] },
      },
      include: { client: { select: { legalName: true } } },
      orderBy: { updatedAt: "asc" },
      take: 100,
    }),
  ]);

  const total = quotations.length + agreements.length + invoices.length;

  return (
    <div>
      <PageHeader
        title="Approval Queue"
        subtitle={`${total} document${total === 1 ? "" : "s"} awaiting human review. Approving locks the version and lets it flow into the final PDF.`}
      />
      <ApprovalsList quotations={quotations} agreements={agreements} invoices={invoices} />
    </div>
  );
}