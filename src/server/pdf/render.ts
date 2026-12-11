import { chromium, type Browser } from "playwright";
import type { ProjectData, ClientData } from "./types";
import { formatPaise, numberToWordsInr } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

let browser: Browser | null = null;

async function launchBrowser(): Promise<Browser> {
  // Vercel functions ship no browser: extract the serverless Chromium build to
  // /tmp and drive it with playwright-core.
  if (process.env.VERCEL) {
    const [{ chromium: playwrightCore }, sparticuz] = await Promise.all([
      import("playwright-core"),
      import("@sparticuz/chromium"),
    ]);
    return (await playwrightCore.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || (await sparticuz.default.executablePath()),
      args: [...sparticuz.default.args, "--no-sandbox", "--disable-setuid-sandbox"],
      headless: true,
    })) as unknown as Browser;
  }
  return chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-setuid-sandbox"] });
}

export async function getBrowser(): Promise<Browser> {
  // Serverless containers freeze between requests, which can leave a cached
  // Chromium process dead on the next invocation. Launch one per render there;
  // reuse only for local dev.
  if (process.env.VERCEL) return launchBrowser();

  if (browser?.isConnected()) return browser;
  browser = await launchBrowser();
  return browser;
}

export async function closeBrowser() {
  if (browser) {
    await browser.close();
    browser = null;
  }
}

export interface RenderInput {
  documentType: string;
  project: ProjectData;
  client: ClientData;
  quotation?: any;
  agreement?: any;
  invoice?: any;
  payment?: any;
  number: string;
  company?: any;
}

export async function renderDocumentToPdf(input: RenderInput): Promise<Buffer> {
  const { documentType, project, client, quotation, agreement, invoice, payment, number, company } = input;

  // Company/org info comes from the DB (spec §11.1) so bank/signatory data is
  // never hardcoded in the renderer.
  const companyRow =
    company ??
    (await prisma.company.findUnique({ where: { organizationId: client.organizationId } }));

  const templateData = buildTemplateData(documentType, project, client, companyRow, quotation, agreement, invoice, payment, number);

  const html = renderTemplate(documentType, templateData);

  const br = await getBrowser();
  const page = await br.newPage();
  try {
    // Templates are fully inlined (no external assets), so `load` is enough;
    // `networkidle` can stall on a hung request until the platform timeout.
    await page.setContent(html, { waitUntil: "load", timeout: 30_000 });

    // Pages are full-A4 `.page` divs with their own padding (40pt/45.4pt), so the
    // PDF margin must be zero — a non-zero margin would shrink the printable area
    // and overflow the fixed-width content.
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
      preferCSSPageSize: true,
    });
    return Buffer.from(pdf);
  } finally {
    await page.close().catch(() => {});
    if (process.env.VERCEL) await br.close().catch(() => {});
  }
}

// Import templates (lazy to avoid circular)
import { renderQuotationTemplate } from "./templates/quotation";
import { renderProfessionalAgreementTemplate } from "./templates/agreement-professional";
import { renderLawyerAgreementTemplate } from "./templates/agreement-lawyer";
import { renderSowTemplate } from "./templates/sow";
import { renderInvoiceTemplate } from "./templates/invoice";
import { renderReceiptTemplate } from "./templates/receipt";
import { renderPackTemplate } from "./templates/pack";

function renderTemplate(type: string, data: any): string {
  switch (type) {
    case "quotation":
      return renderQuotationTemplate(data);
    case "agreement":
      return renderProfessionalAgreementTemplate(data);
    case "lawyer":
      return renderLawyerAgreementTemplate(data);
    case "sow":
      return renderSowTemplate(data);
    case "invoice":
      return renderInvoiceTemplate(data);
    case "receipt":
      return renderReceiptTemplate(data);
    case "pack":
      return renderPackTemplate(data);
    default:
      throw new Error(`Unknown template type: ${type}`);
  }
}

function dateEnGb(d: Date | string | null | undefined): string {
  if (!d) return "";
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function parsePaymentDetails(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    return typeof v === "object" && v !== null ? v : {};
  } catch {
    return {};
  }
}

function buildTemplateData(
  type: string,
  project: ProjectData,
  client: ClientData,
  companyRow: any,
  quotation: any,
  agreement: any,
  invoice: any,
  payment: any,
  number: string
) {
  const today = dateEnGb(new Date());

  // Company data from DB (spec §11.1). Absent fields stay blank so templates
  // preserve underline blanks rather than inventing values.
  const company = {
    name: companyRow?.name ?? "",
    legalName: companyRow?.legalName ?? "",
    address: companyRow?.address ?? "",
    email: companyRow?.email ?? "",
    phone: companyRow?.phone ?? "",
    gstin: companyRow?.gstin ?? "",
    tagline: companyRow?.tagline ?? "",
    website: companyRow?.website ?? "",
    bankAccountName: companyRow?.bankAccountName ?? "",
    bankName: companyRow?.bankName ?? "",
    bankAccountNumber: companyRow?.bankAccountNumber ?? "",
    bankIfsc: companyRow?.bankIfsc ?? "",
    bankUpi: companyRow?.bankUpi ?? "",
    authorizedSignatory: companyRow?.authorizedSignatory ?? "",
    authorizedDesignation: companyRow?.authorizedDesignation ?? "",
    signatureDate: companyRow?.signatureDate || today,
  };

  const base = {
    documentNumber: number,
    today,
    company,
    client: {
      legalName: client.legalName.trim(),
      companyName: client.companyName?.trim() || "",
      address: client.address?.trim() || "",
      billingAddress: (client.billingAddress || client.address)?.trim() || "",
      contactName: client.contactName?.trim() || "",
      email: client.email?.trim() || "",
      phone: client.phone?.trim() || "",
      gstin: client.gstin?.trim() || "",
      authorizedRepresentative: client.authorizedRepresentative?.trim() || "",
      designation: client.designation?.trim() || "",
    },
    project: {
      name: (project.name || "").trim(),
      sowRef: (project.sowRef || "").trim(),
      objective: (project.objective || "").trim(),
      deliverables: (project.deliverables || "").trim(),
      featuresIncluded: (project.featuresIncluded || "").trim(),
      featuresExcluded: (project.featuresExcluded || "").trim(),
      technology: (project.technology || "").trim(),
      clientDependencies: (project.clientDependencies || "").trim(),
      milestones: (project.milestones || "").trim(),
      acceptanceCriteria: (project.acceptanceCriteria || "").trim(),
      revisionAllowance: (project.revisionAllowance || "").trim(),
      supportPeriod: (project.supportPeriod || "").trim(),
      ipOwnership: (project.ipOwnership || "").trim(),
      thirdPartyCosts: (project.thirdPartyCosts || "").trim(),
      paymentSchedule: (project.paymentSchedule || "").trim(),
      cancellationTerms: (project.cancellationTerms || "").trim(),
      specialTerms: (project.specialTerms || "").trim(),
    },
    services:
      project.services?.map((s: any, i: number) => ({
        index: i + 1,
        description: (s.description || "").trim(),
        quantity: s.quantity,
        unit: s.service?.unit || "milestone",
        ratePaise: s.ratePaise,
        amountPaise: s.amountPaise,
        rate: formatPaise(s.ratePaise),
        amount: formatPaise(s.amountPaise),
      })) || [],
  };

  switch (type) {
    case "quotation":
      return {
        ...base,
        quotation: quotation
          ? {
              number: quotation.number,
              date: dateEnGb(quotation.quotationDate),
              validUntil: dateEnGb(quotation.validUntil),
              subtotalPaise: quotation.subtotalPaise ?? 0,
              taxPaise: quotation.taxPaise ?? 0,
              totalPaise: quotation.totalPaise ?? 0,
              paymentTerms: (quotation.paymentTerms ?? "").replace(/\s+/g, " ").trim(),
            }
          : undefined,
      };
    case "agreement":
      return {
        ...base,
        agreement: agreement
          ? {
              number: agreement.number,
              effectiveDate: dateEnGb(agreement.effectiveDate),
              quotationRef: agreement.quotationRef ?? "",
              sowRef: base.project.sowRef,
            }
          : undefined,
      };
    case "lawyer":
      return {
        ...base,
        agreement: agreement
          ? {
              number: agreement.number,
              effectiveDate: dateEnGb(agreement.effectiveDate),
              quotationRef: agreement.quotationRef ?? "",
              sowRef: base.project.sowRef,
              version: "1.0",
              clientReference: "",
            }
          : undefined,
      };
    case "invoice":
      return {
        ...base,
        invoice: invoice
          ? {
              number: invoice.number,
              invoiceDate: dateEnGb(invoice.invoiceDate),
              dueDate: dateEnGb(invoice.dueDate),
              quotationNo: quotation?.number ?? "",
              agreementNo: agreement?.number ?? "",
              projectName: project.name,
              paymentTerms: (quotation?.paymentTerms ?? "").replace(/\s+/g, " ").trim(),
              milestoneName: invoice.milestoneName ?? "",
              subtotalPaise: invoice.subtotalPaise ?? 0,
              discountPaise: invoice.discountPaise ?? 0,
              taxPaise: invoice.taxPaise ?? 0,
              grandTotalPaise: invoice.grandTotalPaise ?? 0,
              notes: (invoice.notes ?? "").replace(/\s+/g, " ").trim(),
              paymentDetails: parsePaymentDetails(invoice.paymentDetails),
            }
          : undefined,
      };
    case "receipt":
      return {
        ...base,
        receipt: payment
          ? {
              number,
              date: today,
              clientName: client.legalName,
              amountPaise: payment.amountPaise ?? 0,
              amount: formatPaise(payment.amountPaise ?? 0),
              amountInWords: numberToWordsInr(payment.amountPaise ?? 0),
              method: payment.method ?? "",
              utr: payment.utr ?? "",
              paymentDate: dateEnGb(payment.paymentDate),
              invoiceNumber: invoice?.number ?? "",
              agreementNumber: agreement?.number ?? "",
              projectName: project.name,
              balanceOutstandingPaise: payment.balanceOutstandingPaise ?? null,
              balanceOutstanding: payment.balanceOutstandingPaise != null ? formatPaise(payment.balanceOutstandingPaise) : "",
            }
          : undefined,
      };
    case "pack":
      return {
        ...base,
        pack: {
          quotationNumber: quotation?.number ?? `ZEM-QTN-${new Date().getFullYear()}-0001`,
          agreementNumber: agreement?.number ?? `ZEM-AGR-${new Date().getFullYear()}-0001`,
          invoiceNumber: invoice?.number ?? `ZEM-INV-${new Date().getFullYear()}-0001`,
          receiptNumber: `ZEM-REC-${new Date().getFullYear()}-0001`,
        },
      };
    default:
      return base;
  }
}
