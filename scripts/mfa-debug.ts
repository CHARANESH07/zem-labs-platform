import { jwtVerify } from "jose";
import { authenticator } from "otplib";

const BASE = "http://localhost:3001";
const SECRET = new TextEncoder().encode(
  "zem-labs-local-dev-secret-0123456789abcdef"
);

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
  };
}

async function main() {
  const login = await post("/api/auth/login", {
    email: "superadmin@zemlabs",
    password: "Zemlabs@123",
    remember: false,
  });
  console.log("login:", login.status, login.data?.requiresMfa);
  const challengeCookie = login.setCookie.split(";")[0];
  const token = challengeCookie.replace("zem_mfa_challenge=", "");
  console.log("token len:", token.length);
  try {
    const { payload } = await jwtVerify(token, SECRET, {
      issuer: "zem-labs-platform",
      audience: "zem-labs-internal",
    });
    console.log("VERIFIES OK:", JSON.stringify(payload));
  } catch (e) {
    console.log("VERIFY FAILED:", (e as Error).message);
  }
}

main();
