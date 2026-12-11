import { formatPaise } from "@/lib/currency";
import { computeTaxPaise, isCompanyRegisteredForGst } from "@/lib/tax";
import { fontFaces, baseCss, logoHtml } from "@/server/pdf/shared";

interface InvoiceData {
  documentNumber: string;
  today: string;
  company: any;
  client: any;
  project: any;
  services: any[];
  invoice?: any;
}

export function renderInvoiceTemplate(data: InvoiceData): string {
  const { documentNumber, today, company, client, services, invoice } = data;
  const inv = invoice || {};

  const subtotalPaise =
    inv.subtotalPaise != null
      ? inv.subtotalPaise
      : services.reduce((sum, s) => sum + (s.ratePaise || 0) * (s.quantity || 0), 0);
  const discountPaise = inv.discountPaise ?? 0;
  const taxPaise = inv.taxPaise != null ? inv.taxPaise : computeTaxPaise(subtotalPaise - discountPaise, company.gstin);
  const grandTotalPaise = inv.grandTotalPaise != null ? inv.grandTotalPaise : subtotalPaise - discountPaise + taxPaise;

  const rows = services.length > 0 ? services.length : 6;
  const lineItems = services.slice(0, 6);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Invoice ${documentNumber}</title>
<style>
${fontFaces()}
${baseCss()}
  body{font-size:8pt}
  .page{width:595.3pt;height:841.9pt;padding:40pt 45.4pt;position:relative}
  .logo{top:48.7pt;left:51.4pt;width:119pt;height:78.6pt}
  .running-head{top:48.7pt}
  .table{font-size:7.5pt}
  .table th{padding:6pt 8pt;text-align:left;font-size:6.7pt}
  .table td{padding:6pt 8pt;font-size:8pt}
  .totals-box{width:45%;margin-left:auto}
  .notes{margin-top:12pt;font-size:7.5pt}
  .authorized{margin-top:20pt;padding-top:10pt;border-top:1pt solid var(--gray);font-size:7.5pt}
</style>
</head>
<body>
<div class="page">
  ${logoHtml()}
  <div class="running-head"><span class="running-title">INVOICE</span>Invoice No.: <span class="underline">${documentNumber}</span> | Invoice Date: <span class="underline">${inv.invoiceDate || today}</span> | Due Date: <span class="underline">${inv.dueDate || ""}</span></div>

  <div class="header-rule"></div>

  <div class="two-col">
    <div class="col from-col">
      <div style="font-size:6.7pt">FROM</div>
      <div style="color:var(--white);font-size:8pt;font-weight:bold">${company.name}</div>
      <div style="font-size:7pt;margin-top:4pt">Email: ${company.email}</div>
      <div style="font-size:7pt">Phone: ${company.phone}</div>
    </div>
    <div class="col to-col">
      <div style="font-size:6.7pt;color:var(--slate)">BILL TO</div>
      <div style="font-size:8pt;font-weight:bold">${client.legalName}</div>
      <div style="font-size:7pt;margin-top:4pt">${client.billingAddress || client.address}</div>
      <div style="font-size:7pt">Contact: ${client.contactName}</div>
      <div style="font-size:7pt">Email: ${client.email}</div>
      <div style="font-size:7pt">Phone: ${client.phone}</div>
    </div>
  </div>

  <div style="margin-top:10pt;font-size:7.5pt">
    <div class="info-row">
      <div><span class="info-label">Quotation No.:</span> <span class="info-value underline">${inv.quotationNo || ""}</span></div>
      <div><span class="info-label">Agreement No.:</span> <span class="info-value underline">${inv.agreementNo || ""}</span></div>
    </div>
    <div class="info-row">
      <div><span class="info-label">Project Name:</span> <span class="info-value underline">${inv.projectName || ""}</span></div>
      <div><span class="info-label">Payment Terms:</span> <span class="info-value underline">${inv.paymentTerms || ""}</span></div>
    </div>
  </div>

  <table class="table">
    <thead>
      <tr>
        <th style="width:4%">#</th>
        <th style="width:38%">DESCRIPTION OF SERVICE</th>
        <th style="width:14%">HSN/SAC*</th>
        <th style="width:7%">QTY</th>
        <th style="width:18%">RATE (₹)</th>
        <th style="width:19%">AMOUNT (₹)</th>
      </tr>
    </thead>
    <tbody>
      ${Array.from({ length: rows }).map((_, i) => {
        const s = lineItems[i];
        return `
      <tr>
        <td class="num">${i + 1}</td>
        <td style="font-family:Helvetica,Arial,sans-serif;font-size:8pt">${s ? s.description : inv.milestoneName && i === 0 ? inv.milestoneName : ""}</td>
        <td></td>
        <td class="num">${s ? s.quantity : ""}</td>
        <td class="num">${s ? s.rate : ""}</td>
        <td class="num">${s ? s.amount : ""}</td>
      </tr>`;
      }).join("")}
    </tbody>
  </table>

  <div class="totals-box">
    <div class="totals-row"><span>Subtotal</span><span>${formatPaise(subtotalPaise)}</span></div>
    <div class="totals-row"><span>Discount</span><span>${discountPaise ? formatPaise(discountPaise) : ""}</span></div>
    <div class="totals-row"><span>Tax${isCompanyRegisteredForGst(company.gstin) ? " (18%)" : " (if applicable)"}</span><span>${formatPaise(taxPaise)}</span></div>
    <div class="totals-row grand"><span>GRAND TOTAL</span><span>${formatPaise(grandTotalPaise)}</span></div>
  </div>

  <div class="payment-details">
    <h4>PAYMENT DETAILS</h4>
    <div class="info-row">
      <div><span class="info-label">Account Name:</span> <span class="info-value">${inv.paymentDetails?.accountName || company.bankAccountName}</span></div>
      <div><span class="info-label">Bank:</span> <span class="info-value">${inv.paymentDetails?.bankName || company.bankName}</span></div>
    </div>
    <div class="info-row">
      <div><span class="info-label">A/C No.:</span> <span class="info-value">${inv.paymentDetails?.accountNumber || company.bankAccountNumber}</span></div>
      <div><span class="info-label">IFSC:</span> <span class="info-value">${inv.paymentDetails?.ifsc || company.bankIfsc}</span></div>
    </div>
    <div class="info-row">
      <div><span class="info-label">UPI:</span> <span class="info-value">${inv.paymentDetails?.upi || company.bankUpi}</span></div>
    </div>
  </div>

  <div class="notes">
    <strong>REFERENCE / NOTES</strong>
    <div style="margin-top:4pt">${inv.notes || ""}</div>
  </div>

  <div class="authorized">
    <p>Authorized By: <span class="underline">${company.authorizedSignatory}</span> Signature: <span class="underline" style="min-width:150pt"></span></p>
  </div>

  <div class="footer"><span>${company.name} | ${company.tagline}</span><span>${company.email} | ${company.website}</span></div>
</div>
</body>
</html>`;
}