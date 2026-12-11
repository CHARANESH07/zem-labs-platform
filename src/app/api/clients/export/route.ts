import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, getIp, getUserAgent } from "@/lib/api";
import { requirePermissionOrThrow } from "@/lib/rbac";
import { PERMISSIONS } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { AppError } from "@/lib/errors";
import { buildClientWorkbook } from "@/server/excel/export";

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_` +
    `${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

// scope=all exports every client in the org; scope=filtered re-applies the
// current q/status filters from the Clients list page.
export async function GET(req: NextRequest) {
  try {
    const user = await requirePermissionOrThrow(PERMISSIONS.CLIENTS_EXPORT);
    const sp = req.nextUrl.searchParams;
    const scope = sp.get("scope") === "filtered" ? "filtered" : "all";
    const q = sp.get("q")?.trim() ?? "";
    const status = sp.get("status") ?? undefined;

    const where = {
      organizationId: user.orgId,
      ...(scope === "filtered" && status ? { status } : {}),
      ...(scope === "filtered" && q
        ? {
            OR: [
              { legalName: { contains: q } },
              { email: { contains: q } },
              { phone: { contains: q } },
            ],
          }
        : {}),
    };

    const clients = await prisma.client.findMany({
      where,
      include: {
        contacts: { orderBy: { createdAt: "asc" } },
        projects: { orderBy: { createdAt: "desc" } },
        quotations: { orderBy: { quotationDate: "desc" } },
        invoices: { orderBy: { invoiceDate: "desc" } },
        payments: {
          include: { invoice: { select: { number: true } } },
          orderBy: { paymentDate: "desc" },
        },
        receipts: {
          include: { payment: { select: { amountPaise: true } } },
          orderBy: { receiptDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (clients.length === 0) {
      throw AppError.unprocessable("No clients match the current filters.");
    }

    const buffer = buildClientWorkbook(clients);
    const filename = `ZEM_Labs_Client_Database_${timestamp()}.xlsx`;

    await logAudit({
      actorId: user.userId,
      actorRole: user.role,
      action: "clients.export",
      resourceType: "client",
      entity: { scope, count: clients.length, q, status },
      ip: getIp(req),
      userAgent: getUserAgent(req),
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": XLSX_MIME,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return apiError(e);
  }
}