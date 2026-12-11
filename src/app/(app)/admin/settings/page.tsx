import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/feedback";
import { CompanySettingsForm } from "@/components/settings/company-settings-form";

export default async function CompanySettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.ORGANIZATION_MANAGE)) {
    redirect("/dashboard");
  }

  const company = await prisma.company.findUnique({ where: { organizationId: user.orgId } });

  return (
    <div>
      <PageHeader
        title="Company Settings"
        subtitle="ZEM Labs provider information used on every generated document. Bank and signatory fields print on real invoices and receipts."
      />
      <div className="max-w-4xl">
        <CompanySettingsForm initial={company ?? undefined} />
      </div>
    </div>
  );
}