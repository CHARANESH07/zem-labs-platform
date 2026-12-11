import { prisma } from "./prisma";
import { config } from "./config";
import { AppError } from "./errors";
import { signJwt, verifyJwt, verifyPassword, verifyTotp } from "./auth";
import type { SessionClaims } from "./auth";

export type AuthResult =
  | { requiresMfa: true; challengeToken: string; user: { id: string; email: string; name: string } }
  | { requiresMfa: false; sessionToken: string; user: { id: string; email: string; name: string } };

/**
 * Authenticate email+password. Returns either a session token (no MFA) or a
 * short-lived MFA challenge token. The challenge must be completed with
 * completeMfa() before a session is issued.
 */
export async function authenticateCredentials(
  email: string,
  password: string,
  remember: boolean
): Promise<AuthResult> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !password) throw AppError.badRequest("Email and password are required");

  const user = await prisma.user.findUnique({ where: { email: normalized } });
  if (!user || user.status !== "ACTIVE" || !user.passwordHash) {
    throw AppError.unauthorized("Invalid credentials");
  }

  const ok = verifyPassword(password, user.passwordHash);
  if (!ok) throw AppError.unauthorized("Invalid credentials");

  if (config.authProvider === "supabase" && user.supabaseId) {
    // Delegated to Supabase Auth in the API route (needs the client). For the
    // local provider path this is the sole verification point.
  }

  const slim = { id: user.id, email: user.email, name: user.name };

  if (user.mfaEnabled) {
    const challengeToken = await signJwt(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        orgId: user.organizationId,
        role: "",
        purpose: "mfa-challenge",
        remember,
      },
      "180s" // 3-minute MFA challenge window
    );
    return { requiresMfa: true, challengeToken, user: slim };
  }

  const sessionToken = await createSessionToken(user.id, remember);
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { requiresMfa: false, sessionToken, user: slim };
}

export async function createSessionToken(userId: string, remember: boolean): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: { include: { role: true } } },
  });
  if (!user || user.status !== "ACTIVE") throw AppError.unauthorized();

  const role = user.roles.map((r) => r.role.name).sort()[0] ?? "VIEWER";
  const claims: SessionClaims = {
    sub: user.id,
    email: user.email,
    name: user.name,
    orgId: user.organizationId,
    role,
    purpose: "session",
    remember,
  };
  return signJwt(claims, remember ? config.jwtRememberExpiresIn : config.jwtExpiresIn);
}

export async function completeMfa(challengeToken: string, token: string): Promise<string> {
  const claims = await verifyJwt<SessionClaims>(challengeToken);
  if (claims.purpose !== "mfa-challenge") throw AppError.unauthorized("Invalid MFA challenge");

  const user = await prisma.user.findUnique({ where: { id: claims.sub } });
  if (!user || user.status !== "ACTIVE") throw AppError.unauthorized("User not found");
  if (!user.mfaEnabled || !user.mfaSecret) {
    throw AppError.unauthorized("MFA is not enabled for this account");
  }

  if (!verifyTotp(token, user.mfaSecret)) {
    throw AppError.unauthorized("Invalid authentication code");
  }

  const sessionToken = await createSessionToken(user.id, claims.remember ?? false);
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), mfaVerifiedAt: new Date() },
  });
  return sessionToken;
}

export async function enrollMfa(userId: string, email: string, secret: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { mfaEnabled: true, mfaSecret: secret },
  });
}

export async function disableMfa(userId: string): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { mfaEnabled: false, mfaSecret: null },
  });
}
