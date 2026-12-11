import { json } from "@/lib/api";
import { getCurrentUser } from "@/lib/rbac";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return json({ user: null }, 401);
  return json({ user });
}
