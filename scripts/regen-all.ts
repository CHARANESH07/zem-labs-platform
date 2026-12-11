import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { renderDocumentToPdf, closeBrowser } from "@/server/pdf/render";

const DRY_RUN = process.env.DRY_RUN === "1";

async function main() {
  const docs = await prisma.document.findMany({
    where: { status: { not: "CANCELLED" } },
    orderBy: { createdAt: "asc" },
  });
  console.log(`found ${docs.length} documents`);

  for (const doc of docs) {
    const data = doc.data ? JSON.parse(doc.data) : {};
    const projectId = data.projectId;
    const clientId = data.clientId;
    if (!projectId || !clientId) {
      console.log(`SKIP ${doc.documentType} ${doc.documentNumber} (no project/client snapshot)`);
      continue;
    }

    const [project, client] = await Promise.all([
      prisma.project.findUnique({ where: { id: projectId }, include: { services: { include: { service: true }, orderBy: { sort: "asc" } } } }),
      prisma.client.findUnique({ where: { id: clientId } }),
    ]);
    if (!project || !client) {
      console.log(`SKIP ${doc.documentNumber} (missing project/client)`);
      continue;
    }
    const company = await prisma.company.findUnique({ where: { organizationId: client.organizationId } });

    const typeMap: Record<string, string> = {
      QUOTATION: "quotation",
      AGREEMENT: "agreement",
      SOW: "sow",
      INVOICE: "invoice",
      RECEIPT: "receipt",
      PACK: "pack",
      LAWYER: "lawyer",
    };
    const documentType = typeMap[doc.documentType] ?? doc.documentType.toLowerCase();
    const number = doc.documentNumber;

    // Resolve backing records the same way pdf-queue does.
    const latestQuotation = await prisma.quotation.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } });
    const latestAgreement = await prisma.agreement.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } });
    const invoice = await prisma.invoice.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } });
    const payment = await prisma.payment.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } });

    const quotation =
      documentType === "quotation" || documentType === "sow"
        ? await prisma.quotation.findFirst({ where: { projectId, clientId, number }, orderBy: { createdAt: "desc" } })
        : invoice?.quotationId
          ? await prisma.quotation.findUnique({ where: { id: invoice.quotationId } })
          : latestQuotation ?? null;

    const agreement =
      documentType === "agreement" || documentType === "lawyer"
        ? await prisma.agreement.findFirst({ where: { projectId, clientId, number }, orderBy: { createdAt: "desc" } })
        : invoice?.agreementId
          ? await prisma.agreement.findUnique({ where: { id: invoice.agreementId } })
          : latestAgreement ?? null;

    try {
      const buf = await renderDocumentToPdf({ documentType, project, client, quotation, agreement, invoice, payment, number, company });
      const checksum = createHash("sha256").update(buf).digest("hex");

      if (DRY_RUN) {
        console.log(`[dry] ${doc.documentType} ${number} -> ${buf.length} bytes`);
        continue;
      }

      let storagePath = doc.storagePath;
      if (!storagePath) {
        const dir = path.join(process.cwd(), "./storage", "documents");
        fs.mkdirSync(dir, { recursive: true });
        storagePath = `local://${path.join(dir, `${doc.id}.pdf`)}`;
      }
      const rel = storagePath.replace("local://", "");
      const target = rel.startsWith("C:") ? rel : path.join(process.cwd(), rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, buf);

      await prisma.document.update({
        where: { id: doc.id },
        data: { storagePath, checksum, status: "GENERATED", templateVersion: "2" },
      });
      console.log(`REGEN ${doc.documentType} ${number} -> ${target} (${buf.length} bytes)`);
    } catch (e) {
      console.error(`FAIL ${doc.documentNumber}: ${e instanceof Error ? e.message : e}`);
    }
  }

  await closeBrowser();
}

main().then(() => process.exit(0)).catch((e) => { console.error("ERR", e); process.exit(1); });