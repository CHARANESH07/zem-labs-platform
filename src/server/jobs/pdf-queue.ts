import { prisma } from "@/lib/prisma";
import { renderDocumentToPdf } from "@/server/pdf/render";
import { storePdf } from "@/server/storage";
import { logAudit } from "@/lib/audit";
import { createHash } from "node:crypto";
import { formatPaise, numberToWordsInr } from "@/lib/currency";

export type GenerateJobInput = {
  documentId: string;
  documentType: string;
  projectId: string;
  clientId: string;
  number: string;
};

export async function generateDocumentJob(input: GenerateJobInput) {
  const job = await prisma.job.create({
    data: {
      type: "pdf.generate",
      status: "PENDING",
      payload: JSON.stringify(input),
      maxAttempts: 3,
      runAfter: new Date(),
    },
  });

  // Process in-process. Await it: serverless functions freeze once the handler
  // returns, so fire-and-forget work is not guaranteed to finish on Vercel.
  if (process.env.QUEUE_DRIVER === "local") {
    await processJob(job.id).catch((e) => console.error("[pdf-queue] background job failed", e));
  }

  return job;
}

async function processJob(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.status !== "PENDING") return;

  await prisma.job.update({ where: { id: jobId }, data: { status: "RUNNING", lockedUntil: new Date(Date.now() + 5 * 60 * 1000), attempts: { increment: 1 } } });

  try {
    const input = job.payload ? JSON.parse(job.payload) as GenerateJobInput : { documentId: "", documentType: "", projectId: "", clientId: "", number: "" };
    const { documentId, documentType, projectId, clientId, number } = input;

    // Load full data
    const [project, client, latestQuotation, latestAgreement, invoice, payment] = await Promise.all([
      prisma.project.findUnique({ where: { id: projectId }, include: { services: { include: { service: true }, orderBy: { sort: "asc" } } } }),
      prisma.client.findUnique({ where: { id: clientId }, include: { contacts: { where: { isPrimary: true } } } }),
      prisma.quotation.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } }),
      prisma.agreement.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } }),
      prisma.invoice.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } }),
      prisma.payment.findFirst({ where: { projectId, clientId }, orderBy: { createdAt: "desc" } }),
    ]);

    if (!project || !client) throw new Error("Project or client not found");

    // Resolve the quotation/agreement that actually backs THIS document so a
    // soft-deleted ("hidden from page") record still supplies valid data and a
    // re-render never picks a newer, unrelated record:
    //  - quotation/sow documents: the record whose number matches this document
    //  - agreements: the record whose number matches this document
    //  - invoices: records linked to the invoice when present, else by number
    const quotation =
      documentType === "quotation" || documentType === "sow"
        ? await prisma.quotation.findFirst({ where: { projectId, clientId, number }, orderBy: { createdAt: "desc" } })
        : invoice?.quotationId
          ? await prisma.quotation.findUnique({ where: { id: invoice.quotationId } })
          : await prisma.quotation.findFirst({ where: { projectId, clientId, number }, orderBy: { createdAt: "desc" } });

    const agreement =
      documentType === "agreement" || documentType === "lawyer"
        ? await prisma.agreement.findFirst({ where: { projectId, clientId, number }, orderBy: { createdAt: "desc" } })
        : invoice?.agreementId
          ? await prisma.agreement.findUnique({ where: { id: invoice.agreementId } })
          : latestAgreement ?? null;

    // Render PDF
    const pdfBuffer = await renderDocumentToPdf({
      documentType,
      project,
      client,
      quotation,
      agreement,
      invoice,
      payment,
      number,
    });

    const checksum = createHash("sha256").update(pdfBuffer).digest("hex");

    // Store PDF
    const storagePath = await storePdf(documentId, pdfBuffer);

    // Update document record
    await prisma.document.update({
      where: { id: documentId },
      data: {
        storagePath,
        checksum,
        status: "GENERATED",
        data: JSON.stringify({ ...(job.payload ? JSON.parse(job.payload) : {}), checksum, storagePath }),
      },
    });

    await prisma.job.update({
      where: { id: jobId },
      data: { status: "SUCCEEDED", result: JSON.stringify({ documentId, documentNumber: number, storagePath, checksum }), lockedUntil: null },
    });

    await logAudit({ action: "documents.generated", resourceType: "document", resourceId: documentId, entity: { documentType, number, checksum } });
  } catch (e) {
    const err = e instanceof Error ? e.message : "Unknown error";
    await prisma.job.update({
      where: { id: jobId },
      data: { status: "FAILED", error: err, lockedUntil: null },
    });
    throw e;
  }
}

export async function startLocalWorker() {
  // Poll for pending jobs (dev mode)
  setInterval(async () => {
    const jobs = await prisma.job.findMany({
      where: { type: "pdf.generate", status: "PENDING" },
      take: 2,
      orderBy: { runAfter: "asc" },
    });
    for (const job of jobs) processJob(job.id).catch(() => {});
  }, 5000);
}