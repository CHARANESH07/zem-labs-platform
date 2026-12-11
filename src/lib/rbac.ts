import { prisma } from "./prisma";
import { AppError } from "./errors";
import { readSessionToken } from "./session";
import { verifyJwt, type SessionClaims } from "./auth";
import { PERMISSIONS, ROLE_PERMISSIONS_MAP, type Permission, type Role } from "./constants";

export type UserContext = {
  userId: string;
  email: string;
  name: string;
  orgId: string;
  role: Role;
  permissions: Permission[];
  isSuperAdmin: boolean;
};

export function hasPermission(ctx: UserContext | null, permission: Permission): boolean {
  if (!ctx) return false;
  return ctx.permissions.includes(permission);
}

export function requirePermission(ctx: UserContext | null, permission: Permission): void {
  if (!hasPermission(ctx, permission)) {
    throw AppError.forbidden();
  }
}

export function hasAnyPermission(ctx: UserContext | null, perms: Permission[]): boolean {
  return perms.some((p) => hasPermission(ctx, p));
}

/**
 * Load the authenticated user context from the session cookie (authoritative:
 * fresh roles/permissions from the DB on every request).
 */
export async function getCurrentUser(): Promise<UserContext | null> {
  const token = await readSessionToken();
  if (!token) return null;
  try {
    const claims = await verifyJwt<SessionClaims>(token);
    if (claims.purpose !== "session") return null;

    const user = await prisma.user.findUnique({
      where: { id: claims.sub },
      include: {
        roles: { include: { role: true } },
        organization: true,
      },
    });
    if (!user || user.status !== "ACTIVE") return null;

    const roleNames = user.roles.map((ur) => ur.role.name) as Role[];
    // Prefer the strongest role for navigation; permissions are a union.
    const primary = pickPrimaryRole(roleNames);
    const permissions = collectPermissions(roleNames);
    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      orgId: user.organizationId,
      role: primary,
      permissions,
      isSuperAdmin: roleNames.includes("SUPER_ADMIN"),
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<UserContext> {
  const ctx = await getCurrentUser();
  if (!ctx) throw AppError.unauthorized();
  return ctx;
}

export async function requirePermissionOrThrow(permission: Permission): Promise<UserContext> {
  const ctx = await requireUser();
  requirePermission(ctx, permission);
  return ctx;
}

function collectPermissions(roles: Role[]): Permission[] {
  const set = new Set<Permission>();
  for (const r of roles) {
    for (const p of ROLE_PERMISSIONS_MAP[r] ?? []) set.add(p);
  }
  return [...set];
}

const ROLE_STRENGTH: Role[] = ["SUPER_ADMIN", "ADMIN", "PROJECT_MANAGER", "ACCOUNTS", "STAFF", "VIEWER"];
function pickPrimaryRole(roles: Role[]): Role {
  for (const r of ROLE_STRENGTH) if (roles.includes(r)) return r;
  return "VIEWER";
}

export const PUBLIC_PERMISSION = PERMISSIONS;
