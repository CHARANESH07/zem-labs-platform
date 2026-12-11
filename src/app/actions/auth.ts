"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { getCurrentUser } from "@/lib/rbac";

export async function logOut() {
  const user = await getCurrentUser();
  if (user) {
    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "auth.signout",
      resourceType: "session",
    });
  }
  await clearSessionCookie();
  redirect("/login");
}
