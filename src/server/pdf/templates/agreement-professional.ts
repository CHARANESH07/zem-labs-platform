import { fontFaces, baseCss, logoHtml } from "@/server/pdf/shared";

interface AgreementData {
  documentNumber: string;
  today: string;
  company: any;
  client: any;
  project: any;
  services: any[];
  agreement?: any;
}

type Clause = { title: string; body: string };

export function renderProfessionalAgreementTemplate(data: AgreementData): string {
  const { documentNumber, today, company, client, project, agreement } = data;
  const a = agreement || {};

  const css = `
${fontFaces()}
${baseCss()}
  body{font-size:8.1pt}
  .page{width:595.3pt;height:841.9pt;padding:40pt 45.4pt;position:relative;page-break-after:always}
  .logo{top:48.7pt;left:51.4pt;width:119pt;height:78.6pt}
  .running-head{top:48.7pt}
  .clause{margin:0;padding:6pt 8pt 2pt}
  .clause h4{color:var(--blue);font-size:10.5pt;font-weight:bold;margin-bottom:3pt}
  .clause p{font-size:7.8pt;line-height:1.45;margin-bottom:4pt}
  .sig-row{display:flex;gap:24pt;margin-top:14pt}
  .sig-col{flex:1}
  .exec-col p{font-size:7.8pt;margin-bottom:4pt}
`;

  const page = (content: string, pageNum: number, runningHead: string, withLogo = true, topPad = true) => `
<div class="page">
  ${withLogo ? logoHtml() : ""}
  ${runningHead ? `<div class="running-head">${runningHead}</div>` : ""}
  ${topPad ? `<div style="height:94pt"></div>` : ""}
  ${content}
  <div class="footer"><span>${company.name} | ${company.tagline}</span><span>${company.email} | ${company.website}</span></div>
</div>`;

  const renderClauses = (clauses: Clause[]) => clauses
    .map((c) => `
  <div class="clause">
    <h4>${c.title}</h4>
    <div>${c.body}</div>
  </div>`)
    .join("");

  // --- Page 1 — cover -----------------------------------------------------
  const page1 = page(`
  <div class="header-rule"></div>

  <div class="info-box">
    <div class="info-row">
      <div><span class="info-label">Agreement No.:</span> <span class="info-value underline">${documentNumber}</span></div>
      <div><span class="info-label">Effective Date:</span> <span class="info-value underline">${a.effectiveDate || today}</span></div>
    </div>
    <div class="info-row">
      <div><span class="info-label">Quotation No.:</span> <span class="info-value underline">${a.quotationRef || ""}</span></div>
      <div><span class="info-label">Project / SOW No.:</span> <span class="info-value underline">${project.sowRef || ""}</span></div>
    </div>
  </div>

  <div class="band">SERVICE PROVIDER / CLIENT</div>
  <div class="two-col">
    <div class="col from-col">
      <div style="font-size:6.7pt">SERVICE PROVIDER</div>
      <div style="color:#fff;font-size:8.1pt;font-weight:bold">${company.name}</div>
      <div style="font-size:7.5pt;margin-top:4pt">Legal / Operating Name: ${company.legalName}</div>
      <div style="font-size:7.5pt">Address: ${company.address}</div>
      <div style="font-size:7.5pt">Email: ${company.email}</div>
      <div style="font-size:7.5pt">Phone: ${company.phone}</div>
    </div>
    <div class="col to-col">
      <div style="font-size:6.7pt;color:var(--slate)">CLIENT</div>
      <div style="font-size:8.1pt;font-weight:bold">${client.legalName}</div>
      <div style="font-size:7.5pt;margin-top:4pt">Legal Name: ${client.legalName}</div>
      <div style="font-size:7.5pt">Registered / Billing Address: ${client.billingAddress || client.address}</div>
      <div style="font-size:7.5pt">Authorized Representative: ${client.authorizedRepresentative}</div>
      <div style="font-size:7.5pt">Email: ${client.email}</div>
      <div style="font-size:7.5pt">Phone: ${client.phone}</div>
    </div>
  </div>

  <div class="clause">
    <h4>RECITALS / PURPOSE</h4>
    <p>${company.name} ("Company") and ${client.legalName} ("Client") enter into this Client Service Agreement ("Agreement") on the Effective Date. The Client wishes to engage the Company to provide technology, software, artificial intelligence/automation, website, backend, analytics, design and related services ("Services"), and the Company agrees to provide the Services on the terms set out in this Agreement. The quotation and statement of work (SOW) form part of this Agreement when accepted by both parties.</p>
  </div>

  ${renderClauses([
    { title: "1. DEFINITIONS", body: `<p>"Deliverables" means the work product to be delivered to the Client as described in the SOW. "Services" means the services described in the SOW and this Agreement, on the basis set out in the accepted quotation. "Client Materials" means content, data, specifications, logos and other materials provided by or on behalf of the Client for use in the Services. "Third-Party Services" means products or services (including paid APIs, plugins, hosting and tools) provided by parties other than the Company.</p>` },
    { title: "2. ORDER OF DOCUMENTS", body: `<p>Where any document conflicts, precedence applies in this order: a signed amendment, this Agreement, a signed SOW, the accepted quotation, and approved written change requests.</p>` },
  ])}
`, 1, `<span class="running-title">Professional Client Service Agreement</span>Agreement No.: <span class="underline">${documentNumber}</span>`, true, false);

  // --- Page 2 — clauses 3–9 ----------------------------------------------
  const page2 = page(renderClauses([
    { title: "3. SCOPE OF SERVICES", body: `<p>The Company shall provide only the Services and Deliverables described in the SOW. Work outside the agreed SOW is not included and requires a separate quotation or an approved Change Request.</p>` },
    { title: "4. PROJECT TIMELINE & DEPENDENCIES", body: `<p>Dates stated in the SOW are estimates unless identified as fixed. The schedule may be extended by late Client materials, approvals, access or other Client-caused delays. Where the Client causes delay, the Company will provide a revised schedule.</p>` },
    { title: "5. CLIENT RESPONSIBILITIES", body: `<p>The Client will provide accurate requirements, content, approvals, access, credentials and test data in a timely manner. The Client represents that it has the rights and permissions in any Client Materials provided, will maintain backups, and will designate an approver for decisions.</p>` },
    { title: "6. FEES, TAXES & PAYMENT", body: `<p>Fees are as set out in the accepted quotation/SOW. GST is charged only where legally applicable and where the Company is actually registered for GST. Payment is due via the payment method stated on the invoice.</p>` },
    { title: "7. ADVANCE, MILESTONE & FINAL PAYMENT POLICY", body: `<p>An advance may be required before work begins. Milestone payments are due on completion of each milestone. The final payment is due before final production deployment, source-code transfer or handover. The Company may suspend services for overdue undisputed invoices after written notice.</p>` },
    { title: "8. CHANGE REQUEST / OUT-OF-SCOPE POLICY", body: `<p>Changes outside the agreed scope require a written Change Request stating the change and its price and schedule impact, approved before chargeable work begins. Informal chat or call requests do not amend the scope.</p>` },
    { title: "9. REVISION POLICY", body: `<p>Revision rounds are as set out in the SOW. New direction, functionality, pages, integrations or redesigns constitute a scope change. Unused revisions do not carry forward.</p>` },
  ]), 2, `CLIENT SERVICE AGREEMENT — TERMS & POLICIES<br>Agreement No.: <span class="underline">${documentNumber}</span>`);

  // --- Page 3 — clauses 10–16 --------------------------------------------
  const page3 = page(renderClauses([
    { title: "10. TESTING & ACCEPTANCE POLICY", body: `<p>The Client will review the delivered work within the testing/review period stated in the SOW and report any material defects in writing. Acceptance does not waive defects that were not discoverable at the time of acceptance.</p>` },
    { title: "11. SUPPORT & BUG-FIX POLICY", body: `<p>The Company provides a limited post-delivery bug-fix period as stated in the SOW, covering reproducible in-scope defects. Coverage and exclusions are as stated in the SOW; ongoing maintenance requires a separate AMC.</p>` },
    { title: "12. INTELLECTUAL PROPERTY — CLIENT MATERIALS", body: `<p>Client Materials remain the property of the Client. The Client grants the Company a limited right to use Client Materials solely to perform the Services.</p>` },
    { title: "13. INTELLECTUAL PROPERTY — ZEM LABS MATERIALS", body: `<p>The Company retains all pre-existing and reusable materials, including frameworks, libraries, generic code, templates, tools, methods and know-how. Nothing in this Agreement transfers such materials unless agreed in writing.</p>` },
    { title: "14. PROJECT-SPECIFIC DELIVERABLES", body: `<p>Ownership and licensing of project-specific Deliverables are as stated in the SOW. Transfer is effective only after full payment. Open-source and third-party components remain subject to their own licences.</p>` },
    { title: "15. CONFIDENTIALITY POLICY", body: `<p>The parties shall keep confidential all non-public information disclosed in connection with this Agreement, subject to standard exclusions: information that becomes public, was already known, is independently developed, or is lawfully received from a third party. Disclosure required by law is permitted.</p>` },
    { title: "16. DATA PROTECTION & SECURITY POLICY", body: `<p>The Company applies reasonable technical and organisational measures to protect data. The Client is responsible for establishing the lawful basis for any personal data it provides. A separate data-processing agreement or security schedule may be agreed.</p>` },
  ]), 3, `CLIENT SERVICE AGREEMENT — TERMS & POLICIES<br>Agreement No.: <span class="underline">${documentNumber}</span>`);

  // --- Page 4 — clauses 17–23 --------------------------------------------
  const page4 = page(renderClauses([
    { title: "17. THIRD-PARTY SERVICES POLICY", body: `<p>Third-party charges, including hosting, paid APIs, plugins and tools, are payable by the Client unless included in the quotation. The Company is not responsible for third-party changes or outages.</p>` },
    { title: "18. SECURITY & CREDENTIALS", body: `<p>Credentials shall be shared through secure channels and used only for authorised purposes. The Client will rotate passwords after handover. The Company does not store permanent production passwords unless agreed in writing.</p>` },
    { title: "19. WARRANTIES", body: `<p>The Company will perform the Services with reasonable skill and care. The Company does not guarantee specific commercial results, revenue or rankings; technology performance depends on external factors beyond the Company's control.</p>` },
    { title: "20. LIMITATION OF LIABILITY", body: `<p>Neither party shall be liable for indirect, incidental, special or consequential losses. The parties may specify an aggregate cap on liability in the SOW. Nothing in this clause excludes liability that cannot be excluded by law.</p>` },
    { title: "21. CLIENT INDEMNITY", body: `<p>The Client is responsible for claims arising from Client Materials, unlawful instructions, missing permissions or misuse of the Services, subject to the Company's own breach or negligence.</p>` },
    { title: "22. SUSPENSION OF SERVICES", body: `<p>The Company may reasonably suspend services after written notice where invoices remain unpaid and undisputed, where Client cooperation is unavailable, or where continued work would create a legal, security or safety concern. Suspension does not waive the Client's payment obligations.</p>` },
    { title: "23. TERMINATION", body: `<p>Either party may terminate for a material breach that remains uncured within a reasonable cure period. Cancellation by the Client is per the SOW. Payment for completed work remains due. Confidential information shall be returned or deleted subject to retention requirements.</p>` },
  ]), 4, `CLIENT SERVICE AGREEMENT — TERMS & POLICIES<br>Agreement No.: <span class="underline">${documentNumber}</span>`);

  // --- Page 5 — clauses 24–33 + SIGNATURES -------------------------------
  const page5 = page(`
  ${renderClauses([
    { title: "24. REFUND & CANCELLATION POLICY", body: `<p>Refunds are determined under the quotation/SOW according to the stage of work. Completed work and non-refundable third-party costs are not refundable. Mandatory consumer rights are not excluded.</p>` },
    { title: "25. FORCE MAJEURE", body: `<p>Neither party is liable for delay or failure caused by events beyond its reasonable control, provided it gives notice and takes reasonable steps to mitigate.</p>` },
    { title: "26. NON-SOLICITATION / PERSONNEL", body: `<p>Any restriction on soliciting personnel must be set out in a separate clause reviewed by counsel. No broad non-solicitation restriction is automatically created by this Agreement.</p>` },
    { title: "27. PORTFOLIO & PUBLICITY", body: `<p>The Company may use non-confidential project information and screenshots for its portfolio only where permitted. Neither party shall make unauthorized disclosure of confidential, personal, credential or proprietary material.</p>` },
    { title: "28. NOTICES & COMMUNICATION", body: `<p>Formal notices shall be sent to the addresses or emails stated in this Agreement. Material changes must be in writing. Routine communication may use the agreed channels.</p>` },
    { title: "29. ASSIGNMENT & SUBCONTRACTING", body: `<p>Neither party may make a material assignment without the other's consent. The Company may use employees, contractors and specialist service providers to perform the Services while remaining responsible for their performance.</p>` },
    { title: "30. INDEPENDENT RELATIONSHIP", body: `<p>The parties act as independent contractors. Nothing in this Agreement creates an employment, agency, franchise or joint-venture relationship.</p>` },
    { title: "31. GOVERNING LAW & DISPUTE RESOLUTION", body: `<p>This Agreement is governed by the laws of India. The parties will first attempt good-faith discussion, then the agreed mediation, arbitration or court mechanism. Jurisdiction: <span class="underline" style="min-width:140pt"></span>, India.</p>` },
    { title: "32. ENTIRE AGREEMENT & SEVERABILITY", body: `<p>This Agreement, together with the SOW, quotation and any amendments, constitutes the entire agreement between the parties. If any provision is invalid, the remainder continues in effect. A failure to enforce a right is not a general waiver.</p>` },
    { title: "33. AMENDMENTS", body: `<p>Material amendments must be in writing and accepted by the authorized representatives of both parties.</p>` },
  ])}

  <div style="font-size:17pt;font-weight:bold;color:var(--navy);margin-top:10pt">SIGNATURES</div>
  <div class="sig-row">
    <div class="sig-col">
      <p>Name: <span class="underline" style="min-width:140pt">${company.authorizedSignatory}</span></p>
      <p>Designation: <span class="underline" style="min-width:140pt">${company.authorizedDesignation}</span></p>
      <p>Signature: <span class="underline" style="min-width:140pt"></span></p>
      <p>Date: <span class="underline" style="min-width:140pt">${company.signatureDate}</span></p>
    </div>
    <div class="sig-col">
      <p>Name: <span class="underline" style="min-width:140pt">${client.authorizedRepresentative || ""}</span></p>
      <p>Designation: <span class="underline" style="min-width:140pt">${client.designation || ""}</span></p>
      <p>Signature: <span class="underline" style="min-width:140pt"></span></p>
      <p>Date: <span class="underline" style="min-width:140pt"></span></p>
    </div>
  </div>
`, 5, `CLIENT SERVICE AGREEMENT — FINAL TERMS<br>Agreement No.: <span class="underline">${documentNumber}</span>`);

  // --- Page 6 — Execution -------------------------------------------------
  const page6 = page(`
  <div class="header-rule"></div>
  <div class="band" style="background:var(--light-blue);color:var(--navy);padding:12pt 8pt;text-align:center;font-weight:bold">EXECUTION</div>
  <div class="sig-row">
    <div class="sig-col exec-col">
      <p><strong>FOR ${company.name.toUpperCase()}</strong></p>
      <p>Legal / Operating Name: <span class="underline" style="min-width:130pt">${company.legalName}</span></p>
      <p>Authorized Representative: <span class="underline" style="min-width:130pt">${company.authorizedSignatory}</span></p>
      <p>Designation: <span class="underline" style="min-width:130pt">${company.authorizedDesignation}</span></p>
      <p>Signature: <span class="underline" style="min-width:130pt"></span></p>
      <p>Date: <span class="underline" style="min-width:130pt">${company.signatureDate}</span></p>
    </div>
    <div class="sig-col exec-col">
      <p><strong>FOR ${client.legalName.toUpperCase()}</strong></p>
      <p>Legal Name: <span class="underline" style="min-width:130pt">${client.legalName}</span></p>
      <p>Authorized Representative: <span class="underline" style="min-width:130pt">${client.authorizedRepresentative || ""}</span></p>
      <p>Designation: <span class="underline" style="min-width:130pt">${client.designation || ""}</span></p>
      <p>Signature: <span class="underline" style="min-width:130pt"></span></p>
      <p>Date: <span class="underline" style="min-width:130pt"></span></p>
    </div>
  </div>
  <p style="font-size:6.9pt;color:var(--slate);margin-top:18pt;line-height:1.5">This template is a practical starting point for a client service agreement. Before signing a high-value, long-term, software- or IP-heavy, data-processing or international contract, both parties should have an Indian lawyer review the final agreement and the project-specific SOW.</p>
`, 6, `<span class="running-title">Client Service Agreement &mdash; Execution</span>Agreement No.: <span class="underline">${documentNumber}</span>`, true, false)

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Client Service Agreement ${documentNumber}</title>
<style>
${css}
</style>
</head>
<body>
${page1}
${page2}
${page3}
${page4}
${page5}
${page6}
</body>
</html>`;
}