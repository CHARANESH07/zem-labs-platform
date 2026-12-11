import { prisma } from "@/lib/prisma";
import { allocateNumber } from "@/lib/numbers";
import { computeTaxPaise } from "@/lib/tax";
import { generateDocumentJob } from "@/server/jobs/pdf-queue";
import { closeBrowser } from "@/server/pdf/render";

const CLIENT_ID = "cmsr94rvy0005wg6cy8nwytdm";
const PROJECT_ID = "cmsr9ykkg000bwg6czoxgq1nl";

async function waitForJob(jobId: string, timeoutMs = 120000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) throw new Error("job missing");
    if (job.status === "SUCCEEDED") return job;
    if (job.status === "FAILED") throw new Error(`job failed: ${job.error}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("job timed out");
}

async function main() {
  const project = await prisma.project.findUnique({ where: { id: PROJECT_ID }, include: { client: true, services: { include: { service: true }, orderBy: { sort: "asc" } } } });
  if (!project || !project.client) throw new Error("missing base data");
  const client = project.client;

  const company = await prisma.company.findUnique({ where: { organizationId: client.organizationId } });
  const subtotalPaise = project.services.reduce((s, x) => s + (x.amountPaise ?? x.quantity * x.ratePaise), 0);
  const taxPaise = computeTaxPaise(subtotalPaise, company?.gstin);

  const { number, quotation } = await prisma.$transaction(async (tx) => {
    const number = await allocateNumber(tx, "QUOTATION");
    const q = await tx.quotation.create({
      data: {
        number,
        clientId: client.id,
        projectId: project.id,
        quotationDate: new Date(),
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        subtotalPaise,
        taxPaise,
        totalPaise: subtotalPaise + taxPaise,
        paymentTerms: project.paymentSchedule,
        status: "SUBMITTED",
        createdBy: null,
      },
    });
    if (project.services.length) {
      await tx.quotationItem.createMany({
        data: project.services.map((s, i) => ({
          quotationId: q.id,
          description: s.description,
          quantity: s.quantity,
          ratePaise: s.ratePaise,
          amountPaise: s.amountPaise ?? s.quantity * s.ratePaise,
          sort: s.sort || i,
        })),
      });
    }
    return { number, quotation: q };
  });

  const doc = await prisma.document.create({
    data: {
      documentType: "QUOTATION",
      documentNumber: number,
      version: 1,
      templateVersion: "1.0",
      status: "GENERATED",
      storagePath: "",
      checksum: "",
      data: JSON.stringify({ documentType: "quotation", number }),
      createdBy: null,
    },
  });

  const job = await generateDocumentJob({ documentId: doc.id, documentType: "quotation", projectId: PROJECT_ID, clientId: CLIENT_ID, number });
  const done = await waitForJob(job.id);
  const result = JSON.parse(done.result || "{}");
  console.log("DOCUMENT:", doc.documentNumber, "documentId", doc.id);
  console.log("JOB:", job.id, done.status);
  console.log("STORAGE:", result.storagePath);
  console.log("CHECKSUM:", result.checksum);
  await closeBrowser();
}

main().then(() => process.exit(0)).catch((e) => { console.error("ERR", e); process.exit(1); });