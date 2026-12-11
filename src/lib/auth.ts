import { SignJWT, jwtVerify } from "jose";
import { compareSync, hashSync } from "bcryptjs";
import { authenticator } from "otplib";
import QRCode from "qrcode";
import { config } from "./config";
import { AppError } from "./errors";

const secret = () => new TextEncoder().encode(config.jwtSecret);

export type SessionClaims = {
  sub: string;
  email: string;
  name: string;
  orgId: string;
  role: string;
  purpose: "session" | "mfa-challenge";
  remember?: boolean;
};

export function hashPassword(plain: string): string {
  return hashSync(plain, 10);
}

export function verifyPassword(plain: string, hash: string | null): boolean {
  if (!hash) return false;
  return compareSync(plain, hash);
}

export async function signJwt(
  claims: SessionClaims,
  ttl: string | number = config.jwtExpiresIn
): Promise<string> {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("zem-labs-platform")
    .setAudience("zem-labs-internal")
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(secret());
}

export async function verifyJwt<T = SessionClaims>(token: string): Promise<T> {
  try {
    const { payload } = await jwtVerify(token, secret(), {
      issuer: "zem-labs-platform",
      audience: "zem-labs-internal",
    });
    return payload as T;
  } catch {
    throw AppError.unauthorized("Session expired or invalid. Please sign in again.");
  }
}

// ---------------------------------------------------------------------------
// TOTP MFA (real authenticator-app support; works with Google Authenticator,
// Authy, etc.). Production hardening note: the TOTP secret is stored in the DB
// (mfaSecret). In production it MUST be encrypted at rest.
// ---------------------------------------------------------------------------
export type TOTPRegistration = {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
};

export function generateTotpSecret(): string {
  return authenticator.generateSecret();
}

export function totpKeyUri(email: string, secret: string): string {
  return authenticator.keyuri(email, "ZEM Labs", secret);
}

export async function totpRegistration(email: string, secret: string): Promise<TOTPRegistration> {
  const otpauthUrl = totpKeyUri(email, secret);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl);
  return { secret, otpauthUrl, qrDataUrl };
}

export function verifyTotp(token: string, secret: string): boolean {
  try {
    authenticator.options = { window: 1 };
    return authenticator.verify({ token: token.trim(), secret });
  } catch {
    return false;
  }
}

// Parse "8h"/"720h" style TTL into seconds (used for cookies).
export function ttlToSeconds(ttl: string): number {
  const m = ttl.match(/^(\d+)([smhd])$/);
  if (!m) return 8 * 3600;
  const n = parseInt(m[1], 10);
  switch (m[2]) {
    case "s":
      return n;
    case "m":
      return n * 60;
    case "h":
      return n * 3600;
    case "d":
      return n * 86400;
    default:
      return n;
  }
}
