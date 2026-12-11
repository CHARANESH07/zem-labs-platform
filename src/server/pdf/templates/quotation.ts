import { formatPaise } from "@/lib/currency";
import { computeTaxPaise, isCompanyRegisteredForGst } from "@/lib/tax";
import { fontFaces, baseCss, logoHtml } from "@/server/pdf/shared";

interface QuotationData {
  documentNumber: string;
  today: string;
  company: any;
  client: any;
  project: any;
  services: any[];
  quotation?: any;
}

export function renderQuotationTemplate(data: QuotationData): string {
  const { documentNumber, today, company, client, project, services, quotation } = data;
  const q = quotation || {};

  // Totals come from the stored quotation when one exists; otherwise computed
  // from line items with the GST-only-if-registered rule.
  const subtotalPaise =
    q.subtotalPaise != null
      ? q.subtotalPaise
      : services.reduce((sum, s) => sum + (s.ratePaise || 0) * (s.quantity || 0), 0);
  const taxPaise = q.taxPaise != null ? q.taxPaise : computeTaxPaise(subtotalPaise, company.gstin);
  const totalPaise = q.totalPaise != null ? q.totalPaise : subtotalPaise + taxPaise;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Quotation ${documentNumber}</title>
<style>
${fontFaces()}
${baseCss()}
  body{font-size:8pt}
  .page{width:595.3pt;height:841.9pt;padding:40pt 45.4pt;position:relative}
  .logo{top:45.9pt;left:51.4pt;width:110.5pt;height:72.8pt}
  .running-head{top:45.9pt}
  .table{font-size:7.5pt}
  .table th{padding:6pt 8pt;text-align:left;font-size:6.7pt}
  .table td{padding:6pt 8pt}
  .totals-box{width:45%;margin-left:auto}
  .payment-terms{margin-top:12pt}
  .payment-terms h4{font-size:7pt;color:var(--slate);text-transform:uppercase;margin-bottom:4pt}
  .payment-terms ul{font-size:7.5pt;padding-left:16pt}
</style>
</head>
<body>
<div class="page">
  ${logoHtml()}
  <div class="running-head"><span class="running-title">QUOTATION</span>Quotation No.: <span class="underline">${documentNumber}</span></div>

  <div class="header-rule"></div>

  <div class="info-box">
    <div class="info-row">
      <div><span class="info-label">Quotation No.:</span> <span class="info-value underline">${documentNumber}</span></div>
      <div><span class="info-label">Date:</span> <span class="info-value underline">${q.date || today}</span></div>
      <div><span class="info-label">Valid Until:</span> <span class="info-value underline">${q.validUntil || ""}</span></div>
    </div>
  </div>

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

  <table class="table">
    <thead>
      <tr>
        <th style="width:5%">#</th>
        <th style="width:45%">SERVICE / DELIVERABLE</th>
        <th style="width:8%">QTY</th>
        <th style="width:21%">RATE (₹)</th>
        <th style="width:21%">AMOUNT (₹)</th>
      </tr>
    </thead>
    <tbody>
      ${services.length > 0
        ? services.map((s) => `
      <tr>
        <td class="num">${s.index}</td>
        <td style="font-family:Helvetica,Arial,sans-serif;font-size:8pt">${s.description}</td>
        <td class="num">${s.quantity}</td>
        <td class="num">${s.rate}</td>
        <td class="num">${s.amount}</td>
      </tr>`).join("")
        : `<tr><td colspan="5" style="text-align:center;color:var(--slate);padding:20pt">No line items configured for this project.</td></tr>`}
    </tbody>
  </table>

  <div class="totals-box">
    <div class="totals-row"><span>Subtotal</span><span>${formatPaise(subtotalPaise)}</span></div>
    <div class="totals-row"><span>GST${isCompanyRegisteredForGst(company.gstin) ? " (18%)" : ""}</span><span>${formatPaise(taxPaise)}</span></div>
    <div class="totals-row grand"><span>TOTAL</span><span>${formatPaise(totalPaise)}</span></div>
  </div>

  <div class="payment-terms">
    <h4>PAYMENT TERMS</h4>
    <ul>
      ${(q.paymentTerms || "50% advance on signing. 40% on milestone completion. 10% on final delivery.").replace(/\s+/g, " ").split(/[;•\n]/).filter((t: string) => t.trim()).map((t: string) => `<li>${t.trim()}</li>`).join("")}
    </ul>
  </div>

  <div style="margin-top:20pt;font-size:8pt">
    <p><strong>Prepared by:</strong> ${company.name}</p>
    <p style="margin-top:6pt"><strong>Authorized by:</strong> <span class="underline" style="min-width:180pt">${company.authorizedSignatory}</span></p>
  </div>

  <div class="footer"><span>${company.name} | ${company.tagline}</span><span>${company.email} | ${company.website}</span></div>
</div>
</body>
</html>`;
}