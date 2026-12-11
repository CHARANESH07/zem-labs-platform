import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/rbac";
import { MfaForm } from "@/components/auth/mfa-form";

export default async function MfaPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return <MfaForm />;
}
