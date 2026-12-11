import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { renderDocumentToPdf, closeBrowser } from "@/server/pdf/render";

const DOWNLOADS = [
  "C:/Users/chara/Downloads/QUOTATION-ZEM-QTN-2026-0002.pdf",
  "C:/Users/chara/Downloads/QUOTATION-ZEM-QTN-2026-0002 (1).pdf",
  "C:/Users/chara/Downloads/QUOTATION-ZEM-QTN-2026-0002 (2).pdf",
  "C:/Users/chara/Downloads/QUOTATION-ZEM-QTN-2026-0002 (3).pdf",
];

async function main() {
  const doc = await prisma.document.findFirst({ where: { documentNumber: "ZEM-QTN-2026-0002", documentType: "QUOTATION" } });
  if (!doc) throw new Error("doc not found");
  const data = doc.data ? JSON.parse(doc.data) : {};
  console.log("doc data:", JSON.stringify(data));
  const projectId = data.projectId || "cmsr9ykkg000bwg6czoxgq1nl";
  const clientId = data.clientId || "cmsr94rvy0005wg6cy8nwytdm";

  const [project, client] = await Promise.all([
    prisma.project.findUnique({ where: { id: projectId }, include: { services: { include: { service: true }, orderBy: { sort: "asc" } } } }),
    prisma.client.findUnique({ where: { id: clientId } }),
  ]);
  if (!project || !client) throw new Error("missing base data");
  const company = await prisma.company.findUnique({ where: { organizationId: client.organizationId } });

  // Restore the quotation record that backs this document (delete only hides it
  // from the page — the information itself must be preserved).
  const subtotalPaise = project.services.reduce((s, x) => s + (x.amountPaise ?? x.quantity * x.ratePaise), 0);
  const { computeTaxPaise } = await import("@/lib/tax");
  const taxPaise = computeTaxPaise(subtotalPaise, company?.gstin);
  const quotation = await prisma.quotation.upsert({
    where: { number: "ZEM-QTN-2026-0002" },
    update: {},
    create: {
      number: "ZEM-QTN-2026-0002",
      clientId: client.id,
      projectId: project.id,
      quotationDate: new Date("2026-08-13T06:19:05.000Z"),
      validUntil: new Date("2026-09-12T06:19:05.000Z"),
      subtotalPaise,
      taxPaise,
      totalPaise: subtotalPaise + taxPaise,
      paymentTerms: project.paymentSchedule,
      status: "CANCELLED",
      createdBy: null,
    },
  });
  console.log("restored quotation record", quotation.id, "| validUntil", quotation.validUntil, "| status", quotation.status);
  if (project.services.length) {
    const existingItems = await prisma.quotationItem.count({ where: { quotationId: quotation.id } });
    if (existingItems === 0) {
      await prisma.quotationItem.createMany({
        data: project.services.map((s, i) => ({
          quotationId: quotation.id,
          description: s.description,
          quantity: s.quantity,
          ratePaise: s.ratePaise,
          amountPaise: s.amountPaise ?? s.quantity * s.ratePaise,
          sort: s.sort || i,
        })),
      });
    }
  }

  const buf = await renderDocumentToPdf({ documentType: "quotation", project, client, number: "ZEM-QTN-2026-0002", company, quotation });
  console.log("rendered", buf.length, "bytes");

  const rel = doc.storagePath.replace("local://", "");
  const target = rel.startsWith("C:") ? rel : path.join(process.cwd(), rel);
  fs.writeFileSync(target, buf);
  console.log("overwrote app storage:", target);

  const checksum = createHash("sha256").update(buf).digest("hex");
  await prisma.document.update({ where: { id: doc.id }, data: { checksum, status: "GENERATED" } });
  console.log("updated document checksum", checksum);

  for (const p of DOWNLOADS) {
    fs.writeFileSync(p, buf);
    console.log("overwrote", p);
  }
  await closeBrowser();
}

main().then(() => process.exit(0)).catch((e) => { console.error("ERR", e); process.exit(1); });