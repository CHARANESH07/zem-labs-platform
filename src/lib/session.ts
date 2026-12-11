import { cookies } from "next/headers";
import { config } from "./config";
import { ttlToSeconds } from "./auth";

export const SESSION_COOKIE = "zem_session";
export const MFA_CHALLENGE_COOKIE = "zem_mfa_challenge";

const secure = config.isProd;

export async function readSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function readMfaChallenge(): Promise<string | null> {
  const store = await cookies();
  return store.get(MFA_CHALLENGE_COOKIE)?.value ?? null;
}

export async function setSessionCookie(token: string, remember: boolean): Promise<void> {
  const store = await cookies();
  const ttl = remember ? config.jwtRememberExpiresIn : config.jwtExpiresIn;
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: ttlToSeconds(ttl),
  });
}

export async function setMfaChallengeCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(MFA_CHALLENGE_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 180, // 3 minutes to complete MFA
  });
}

export async function clearMfaChallengeCookie(): Promise<void> {
  const store = await cookies();
  store.delete(MFA_CHALLENGE_COOKIE);
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(MFA_CHALLENGE_COOKIE);
}
