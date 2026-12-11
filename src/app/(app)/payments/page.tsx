import { redirect } from "next/navigation";
import { getCurrentUser, hasPermission } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/feedback";
import { PaymentsList, PaymentForm } from "@/components/payments/payments-list";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, PERMISSIONS.FINANCIAL_READ)) redirect("/dashboard");

  const [payments, clients, projects, invoices] = await Promise.all([
    prisma.payment.findMany({
      where: { client: { organizationId: user.orgId }, status: "ACTIVE" },
      include: {
        client: { select: { legalName: true } },
        project: { select: { name: true } },
        invoice: { select: { number: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.client.findMany({
      where: { organizationId: user.orgId, status: "ACTIVE" },
      select: { id: true, legalName: true },
      orderBy: { legalName: "asc" },
    }),
    prisma.project.findMany({
      where: { client: { organizationId: user.orgId } },
      select: { id: true, name: true, clientId: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.invoice.findMany({
      where: { client: { organizationId: user.orgId }, status: { notIn: ["CANCELLED", "PAID"] } },
      select: { id: true, number: true, clientId: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const canRecord = hasPermission(user, PERMISSIONS.PAYMENTS_WRITE);
  const canDelete = hasPermission(user, PERMISSIONS.PAYMENTS_DELETE);
  const totalReceived = payments.reduce((s, p) => s + p.amountPaise, 0);

  return (
    <div>
      <PageHeader
        title="Payments"
        subtitle={`${payments.length} payment${payments.length === 1 ? "" : "s"} recorded · ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(totalReceived / 100)} received`}
        actions={
          canRecord ? (
            <details className="relative">
              <summary className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110 cursor-pointer list-none">
                + Record Payment
              </summary>
              <div className="absolute right-0 top-12 w-[440px] max-w-[90vw] z-20">
                <PaymentForm clients={clients} projects={projects} invoices={invoices} />
              </div>
            </details>
          ) : undefined
        }
      />

      <PaymentsList payments={payments} canDelete={canDelete} />
    </div>
  );
}