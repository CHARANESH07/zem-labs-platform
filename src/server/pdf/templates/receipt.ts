import { formatPaise, numberToWordsInr } from "@/lib/currency";
import { fontFaces, baseCss, logoHtml } from "@/server/pdf/shared";

interface ReceiptData {
  documentNumber: string;
  today: string;
  company: any;
  client: any;
  project: any;
  receipt?: any;
}

export function renderReceiptTemplate(data: ReceiptData): string {
  const { documentNumber, today, company, client, project, receipt } = data;
  const r = receipt || {};
  const amountPaise = r.amountPaise ?? 0;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Receipt ${documentNumber}</title>
<style>
${fontFaces()}
${baseCss()}
  body{font-size:8pt}
  .page{width:595.3pt;height:841.9pt;padding:40pt 45.4pt;position:relative}
  .logo{top:48.7pt;left:51.4pt;width:119pt;height:78.6pt}
  .running-head{top:48.7pt}
  .received-heading{font-size:10pt;font-weight:bold;color:var(--blue);margin:10pt 0 6pt}
  .table{font-size:7.5pt;margin-top:8pt}
  .table th{padding:6pt 8pt;text-align:left;font-size:6.7pt}
  .table td{padding:6pt 8pt;font-size:8pt}
  .contact-strip{position:absolute;bottom:10pt;left:45.4pt;right:45.4pt;font-size:5.5pt;color:var(--slate);text-align:center}
</style>
</head>
<body>
<div class="page">
  ${logoHtml()}
  <div class="running-head"><span class="running-title">PAYMENT RECEIPT</span>Receipt No.: <span class="underline">${documentNumber}</span> | Receipt Date: <span class="underline">${r.date || today}</span></div>

  <div class="header-rule"></div>

  <div class="info-box">
    <div class="info-row">
      <div><span class="info-label">Receipt No.:</span> <span class="info-value underline">${documentNumber}</span></div>
      <div><span class="info-label">Receipt Date:</span> <span class="info-value underline">${r.date || today}</span></div>
    </div>
  </div>

  <div class="received-heading">RECEIVED FROM</div>
  <div class="two-col">
    <div class="col" style="background:var(--light-blue);border:1pt solid var(--blue);padding:8pt">
      <div><span class="info-label">Client / Company Name:</span> <span class="info-value underline">${client.legalName}</span></div>
      <div style="margin-top:4pt"><span class="info-label">Address:</span> <span class="info-value underline">${client.billingAddress || client.address}</span></div>
      <div style="margin-top:4pt"><span class="info-label">Contact Person:</span> <span class="info-value underline">${client.contactName}</span> <span class="info-label">Email:</span> <span class="info-value underline">${client.email}</span></div>
      <div style="margin-top:4pt"><span class="info-label">Phone:</span> <span class="info-value underline">${client.phone}</span></div>
    </div>
  </div>

  <div class="band">PAYMENT INFORMATION / DETAIL</div>
  <table class="table">
    <thead><tr><th style="width:4%">#</th><th style="width:34%">Particulars</th><th>Details</th></tr></thead>
    <tbody>
      <tr><td class="num">1</td><td>Amount Received</td><td class="underline">${formatPaise(amountPaise)}</td></tr>
      <tr><td class="num">2</td><td>Amount in Words</td><td class="underline">${numberToWordsInr(amountPaise)}</td></tr>
      <tr><td class="num">3</td><td>Payment Method</td><td class="underline">${r.method || ""}</td></tr>
      <tr><td class="num">4</td><td>Transaction / UTR Reference</td><td class="underline">${r.utr || ""}</td></tr>
      <tr><td class="num">5</td><td>Payment Date</td><td class="underline">${r.paymentDate || r.date || today}</td></tr>
      <tr><td class="num">6</td><td>Against Invoice No.</td><td class="underline">${r.invoiceNumber || ""}</td></tr>
      <tr><td class="num">7</td><td>Against Agreement No.</td><td class="underline">${r.agreementNumber || ""}</td></tr>
      <tr><td class="num">8</td><td>Project Name</td><td class="underline">${r.projectName || project.name}</td></tr>
      <tr><td class="num">9</td><td>Balance Outstanding (if any)</td><td class="underline">${r.balanceOutstanding || ""}</td></tr>
    </tbody>
  </table>

  <div style="margin-top:12pt">
    <div class="received-heading" style="margin:0 0 4pt">RECEIPT CONFIRMATION</div>
    <p style="font-size:8pt">This receipt acknowledges the payment received against the referenced invoice/project, subject to the applicable agreement and payment terms.</p>
  </div>

  <div class="sig-block">
    <div class="signature-row">
      <div class="sig-col">
        <div class="sig-band">RECEIVED BY - ZEM LABS</div>
        <p style="margin-top:8pt;font-size:8pt">Name: <span class="underline">${company.authorizedSignatory}</span></p>
        <p style="font-size:8pt">Designation: <span class="underline">${company.authorizedDesignation}</span></p>
        <p style="font-size:8pt">Signature: <span class="underline" style="min-width:150pt"></span></p>
        <p style="font-size:8pt">Date: <span class="underline">${today}</span></p>
      </div>
      <div class="sig-col">
        <div class="sig-band">CLIENT ACKNOWLEDGEMENT</div>
        <p style="margin-top:8pt;font-size:8pt">Name: <span class="underline">${client.authorizedRepresentative || ""}</span></p>
        <p style="font-size:8pt">Designation: <span class="underline">${client.designation || ""}</span></p>
        <p style="font-size:8pt">Signature: <span class="underline" style="min-width:150pt"></span></p>
        <p style="font-size:8pt">Date: <span class="underline"></span></p>
      </div>
    </div>
  </div>

  <div class="footer"><span>${company.name} | ${company.tagline}</span><span>${company.email} | ${company.website}</span></div>
  <div class="contact-strip">${company.name} | ${company.email} | ${company.website}</div>
</div>
</body>
</html>`;
}