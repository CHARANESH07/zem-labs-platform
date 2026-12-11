import { authenticator } from "otplib";

const BASE = "http://localhost:3001";

async function post(path: string, body: unknown, cookie?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (cookie) headers["cookie"] = cookie;
  const res = await fetch(BASE + path, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    redirect: "manual",
  });
  return {
    status: res.status,
    data: await res.json().catch(() => null),
    setCookie: res.headers.get("set-cookie") ?? "",
    setCookieArr: res.headers.getSetCookie(),
  };
}

async function main() {
  // 1. Login with MFA-enabled account
  const login = await post("/api/auth/login", {
    email: "superadmin@zemlabs",
    password: "Zemlabs@123",
    remember: false,
  });
  console.log("login:", login.status, JSON.stringify(login.data));
  if (login.status !== 200 || !login.data?.requiresMfa) {
    throw new Error("Expected MFA challenge");
  }
  const challengeCookie = login.setCookie.split(";")[0];
  console.log("challenge cookie:", challengeCookie.slice(0, 40) + "…");

  // 2. Verify challenge exists
  const chk = await fetch(BASE + "/api/auth/mfa", { headers: { cookie: challengeCookie } });
  console.log("hasChallenge:", (await chk.json()).hasChallenge);

  // 3. Compute a real TOTP and submit it
  const secret = "HYRT4SC6I4YGQ2QG"; // printed by seed for superadmin@zemlabs
  const token = authenticator.generate(secret);
  const mfa = await post("/api/auth/mfa", { token }, challengeCookie);
  console.log("mfa:", mfa.status, JSON.stringify(mfa.data));
  if (mfa.status !== 200) throw new Error("MFA verification failed");

  const setCookies = mfa.setCookieArr;
  console.log("set-cookie headers:", setCookies.map((c) => c.split(";")[0]));
  const sessionToken = setCookies
    .find((c) => c.startsWith("zem_session="))
    ?.replace("zem_session=", "");
  console.log("session token present:", Boolean(sessionToken));

  // 4. Access a protected endpoint with the session
  const me = await fetch(BASE + "/api/auth/me", {
    headers: { cookie: `zem_session=${sessionToken}` },
  });
  const meJson = await me.json();
  console.log("me:", me.status, JSON.stringify({ role: meJson.user?.role, permissions: meJson.user?.permissions?.length }));
}

main().catch((e) => {
  console.error("MFA TEST FAILED:", e.message);
  process.exit(1);
});
