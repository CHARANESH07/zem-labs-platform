import { json } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { config } from "@/lib/config";

export async function GET() {
  let db = "ok";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    db = "error";
  }
  return json({
    status: db === "ok" ? "ok" : "degraded",
    uptime: process.uptime(),
    env: config.nodeEnv,
    authProvider: config.authProvider,
    storageDriver: config.storageDriver,
    queueDriver: config.queueDriver,
    db,
  });
}
