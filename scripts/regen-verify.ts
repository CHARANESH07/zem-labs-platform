import fs from "node:fs";
import { prisma } from "@/lib/prisma";
import { renderDocumentToPdf, closeBrowser } from "@/server/pdf/render";

const OUT = process.env.OUT || "C:/Users/chara/AppData/Local/Temp/opencode/regen";
const CLIENT_ID = "cmsr94rvy0005wg6cy8nwytdm";
const PROJECT_ID = "cmsr9ykkg000bwg6czoxgq1nl";

async function main() {
  const client = await prisma.client.findUnique({ where: { id: CLIENT_ID }, include: { contacts: { where: { isPrimary: true } } } });
  const project = await prisma.project.findUnique({ where: { id: PROJECT_ID }, include: { services: { include: { service: true }, orderBy: { sort: "asc" } } } });
  if (!client || !project) throw new Error("missing base data");
  const company = await prisma.company.findUnique({ where: { organizationId: client.organizationId } });
  const quotation = await prisma.quotation.findFirst({ where: { projectId: project.id, clientId: client.id }, orderBy: { createdAt: "desc" } });
  const agreement = await prisma.agreement.findFirst({ where: { projectId: project.id, clientId: client.id }, orderBy: { createdAt: "desc" } });
  const invoice = await prisma.invoice.findUnique({ where: { number: "ZEM-INV-2026-0005" } });
  const payment = await prisma.payment.findFirst({ where: { projectId: project.id, clientId: client.id }, orderBy: { createdAt: "desc" } });

  // Mirror pdf-queue: invoice-linked quotation/agreement preferred
  const [invoiceQuotation, invoiceAgreement] = await Promise.all([
    invoice?.quotationId ? prisma.quotation.findUnique({ where: { id: invoice.quotationId } }) : Promise.resolve(null),
    invoice?.agreementId ? prisma.agreement.findUnique({ where: { id: invoice.agreementId } }) : Promise.resolve(null),
  ]);

  fs.mkdirSync(OUT, { recursive: true });

  const run = async (documentType: string, number: string, extras: Record<string, unknown>) => {
    const buf = await renderDocumentToPdf({ documentType, project, client, company, number, ...extras });
    fs.writeFileSync(`${OUT}/${documentType}-${number}.pdf`, buf);
    console.log(`wrote ${documentType}-${number}.pdf (${buf.length} bytes)`);
  };

  await run("quotation", "QTN-2026-0004-regen", { quotation });
  await run("invoice", "INV-2026-0005-regen", { quotation: invoiceQuotation, agreement: invoiceAgreement, invoice });
  await run("receipt", "REC-2026-0004-regen", { payment, invoice });
  await run("sow", "SOW-regen", {});
  await run("agreement", "AGR-regen", { agreement, quotation });

  await closeBrowser();
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });