import { prisma } from "@/lib/prisma";
import { authenticator } from "otplib";

async function main() {
  const u = await prisma.user.findUnique({ where: { email: "superadmin@zemlabs" } });
  if (!u) throw new Error("user not found");
  if (!u.mfaSecret) throw new Error("no mfaSecret stored");

  authenticator.options = { window: 1 };
  console.log("secret:", u.mfaSecret);
  console.log("otpauth URI:");
  console.log(authenticator.keyuri("superadmin@zemlabs", "ZEM Labs", u.mfaSecret));
  console.log("");
  const code = authenticator.generate(u.mfaSecret);
  const remaining = authenticator.timeRemaining();
  console.log("Current 6-digit code:", code);
  console.log("Valid for another", remaining, "seconds (new code every 30s)");
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });