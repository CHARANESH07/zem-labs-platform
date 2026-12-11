import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { ClientForm } from "@/components/clients/client-form";
import { PageHeader } from "@/components/ui/feedback";

export default async function NewClientPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.CLIENTS_CREATE)) {
    redirect("/clients");
  }

  return (
    <div>
      <PageHeader
        title="Create Client"
        subtitle="Enter the customer details once — they are reused across quotations, agreements, SOWs, invoices, receipts and the final document pack."
      />
      <div className="max-w-3xl">
        <ClientForm />
      </div>
    </div>
  );
}
