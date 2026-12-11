import { NextRequest } from "next/server";
import { json } from "@/lib/api";
import { clearSessionCookie } from "@/lib/session";
import { getCurrentUser } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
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
  return json({ ok: true });
}
