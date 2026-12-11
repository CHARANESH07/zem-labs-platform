import { fontFaces, baseCss, logoHtml } from "@/server/pdf/shared";

interface LawyerAgreementData {
  documentNumber: string;
  today: string;
  company: any;
  client: any;
  project: any;
  services: any[];
  agreement?: any;
}

type Clause = { title: string; body: string };

export function renderLawyerAgreementTemplate(data: LawyerAgreementData): string {
  const { documentNumber, today, company, client, project, agreement } = data;
  const a = agreement || {};

  const css = `
${fontFaces()}
${baseCss()}
  body{font-size:7.7pt}
  .page{width:595.3pt;height:841.9pt;padding:40pt 45.4pt;position:relative;page-break-after:always}
  .logo{top:45.9pt;left:51.4pt;width:110.5pt;height:72.8pt}
  .running-head{top:45.9pt}
  .clause{margin:0;padding:4pt 8pt 0}
  .clause h4{color:var(--blue);font-size:9.5pt;font-weight:bold;margin-bottom:2pt}
  .clause p{font-size:7.7pt;line-height:1.42;margin-bottom:3pt}
  .sig-row{display:flex;gap:24pt;margin-top:12pt}
  .sig-col{flex:1}
  .exec-col p{font-size:7.7pt;margin-bottom:4pt}
  .check-table th{padding:5pt 8pt;text-align:left;font-size:6.7pt}
  .check-table td{padding:5pt 8pt;font-size:7.7pt;vertical-align:top}
  .sched-table th:first-child, .check-table th:first-child{text-align:center}
  .sched-table .num, .check-table .num{text-align:center}
`;

  const termsRunningHead = `<span class="running-title">ZEM LABS - MASTER CLIENT SERVICES AGREEMENT</span>TERMS &amp; CONDITIONS<br>Agreement No.: <span class="underline">${documentNumber}</span>`;

  const clausePage = (clauses: Clause[], pageNum: number, runningHead: string) => `
<div class="page">
  ${logoHtml()}
  <div class="running-head">${runningHead}</div>
  <div class="header-rule"></div>
  ${clauses.map((c) => `
  <div class="clause">
    <h4>${c.title}</h4>
    <div>${c.body}</div>
  </div>`).join("")}
  <div class="footer"><span>ZEM Labs / Client Service Agreement - Counsel Review Draft</span><span>Page ${pageNum}</span></div>
</div>`;

  // --- Page 1 — cover -----------------------------------------------------
  const page1 = `
<div class="page">
  ${logoHtml()}
  <div class="running-head"><span class="running-title">ZEM LABS - MASTER CLIENT SERVICES AGREEMENT</span>COUNSEL / LAWYER REVIEW VERSION</div>

  <div class="header-rule"></div>

  <div class="band" style="padding:8pt 8pt;font-weight:bold">LEGAL DRAFT - FOR LAWYER REVIEW</div>

  <p style="font-size:7.7pt;margin:8pt 0">This is a professionally structured commercial contract template. It is not a government-issued form or a legal opinion. The final contracting party, stamp duty, tax treatment, IP, liability, dispute mechanism and project-specific terms must be confirmed by an Indian advocate or qualified legal professional before execution.</p>

  <div class="info-box">
    <div class="info-row">
      <div><span class="info-label">Agreement No.:</span> <span class="info-value underline">${documentNumber}</span></div>
      <div><span class="info-label">Effective Date:</span> <span class="info-value underline">${a.effectiveDate || today}</span></div>
    </div>
    <div class="info-row">
      <div><span class="info-label">Quotation No.:</span> <span class="info-value underline">${a.quotationRef || ""}</span></div>
      <div><span class="info-label">SOW No.:</span> <span class="info-value underline">${project.sowRef || ""}</span></div>
    </div>
    <div class="info-row">
      <div><span class="info-label">Client Reference:</span> <span class="info-value underline">${a.clientReference || ""}</span></div>
      <div><span class="info-label">Version:</span> <span class="info-value underline">${a.version || "1.0"}</span></div>
    </div>
  </div>

  <div class="band">SERVICE PROVIDER / CLIENT</div>
  <div class="two-col">
    <div class="col from-col">
      <div style="font-size:6.7pt">SERVICE PROVIDER</div>
      <div style="color:#fff;font-size:7.7pt;font-weight:bold">${company.name}</div>
      <div style="font-size:7.2pt;margin-top:4pt">Legal / Contracting Name: ${company.legalName}</div>
      <div style="font-size:7.2pt">Address: ${company.address}</div>
      <div style="font-size:7.2pt">Email: ${company.email}</div>
      <div style="font-size:7.2pt">Phone: ${company.phone}</div>
    </div>
    <div class="col to-col">
      <div style="font-size:6.7pt;color:var(--slate)">CLIENT</div>
      <div style="font-size:7.7pt;font-weight:bold">${client.legalName}</div>
      <div style="font-size:7.2pt;margin-top:4pt">Legal Name: ${client.legalName}</div>
      <div style="font-size:7.2pt">Registered / Principal Address: ${client.billingAddress || client.address}</div>
      <div style="font-size:7.2pt">Authorized Representative: ${client.authorizedRepresentative}</div>
      <div style="font-size:7.2pt">Designation: ${client.designation}</div>
      <div style="font-size:7.2pt">Email: ${client.email}</div>
    </div>
  </div>

  <div class="clause">
    <h4>A. RECITALS</h4>
    <div><p>The Client wishes to procure technology and digital services, and ${company.name} agrees to provide the Services set out in the SOW and accepted quotation on the terms of this Agreement.</p></div>
  </div>
  <div class="clause">
    <h4>B. LEGAL CAPACITY & AUTHORITY</h4>
    <div><p>Each party represents that it has the capacity and authority to enter this Agreement. A trade name is not a separate legal entity. ${company.name} shall not be described as a private limited company, LLP or partnership unless that status actually exists.</p></div>
  </div>
  <div class="clause">
    <h4>C. DOCUMENT HIERARCHY</h4>
    <div><p>A signed amendment prevails over this Agreement, which prevails over the SOW, which prevails over the quotation. Change Requests amend only the scope stated in them.</p></div>
  </div>

  <div class="footer"><span>ZEM Labs / Client Service Agreement - Counsel Review Draft</span><span>Page 1</span></div>
</div>`;

  // --- Pages 2–5 — clauses 1–54 -------------------------------------------
  const page2 = clausePage([
    { title: "1. DEFINITIONS", body: `<p>"Agreement", "Client Materials", "Deliverables", "Services", "Third-Party Services" and "Confidential Information" have the meanings set out in this Agreement and the SOW.</p>` },
    { title: "2. SCOPE OF SERVICES", body: `<p>The Company will provide the Services with reasonable skill and care, in accordance with the SOW. Nothing is included unless expressly stated.</p>` },
    { title: "3. STATEMENT OF WORK", body: `<p>The SOW should specify objectives, Deliverables, assumptions, exclusions, dependencies, acceptance criteria, milestones, fees, support, ownership/licensing and project-specific risk allocation.</p>` },
    { title: "4. CLIENT COOPERATION", body: `<p>The Client will provide timely access, content, credentials, approvals, decisions and test data. Client-caused delay may extend the schedule and add documented cost.</p>` },
    { title: "5. PROJECT MANAGEMENT", body: `<p>Each party nominates an authorised project contact. Instructions affecting scope, price, ownership, delivery or acceptance must be confirmed in writing.</p>` },
    { title: "6. SUBCONTRACTING", body: `<p>The Company may use employees, contractors and specialist vendors subject to confidentiality and security obligations.</p>` },
    { title: "7. CHANGE CONTROL", body: `<p>Changes are implemented through a written Change Request stating the change, fee impact and schedule impact. Work begins only after approval.</p>` },
    { title: "8. REVISION POLICY", body: `<p>Revision rounds are as set out in the SOW. New direction or functionality is a Change Request.</p>` },
    { title: "9. DELIVERY & HANDOVER", body: `<p>Delivery, deployment, source-code transfer, credentials and documentation follow the SOW and the Client's payment status.</p>` },
    { title: "10. FEES", body: `<p>Fees are per the accepted quotation/SOW and are exclusive of taxes and external costs unless stated.</p>` },
    { title: "11. TAXES", body: `<p>Each party complies with applicable tax law. GST is charged only where legally applicable and the Company is entitled or required to charge it. The Company makes no GST representation unless it is registered.</p>` },
    { title: "12. PAYMENT", body: `<p>Milestones and due dates are per the SOW, covering advance, milestone and final payment. Handover may be conditional on amounts due where the SOW so provides.</p>` },
    { title: "13. INVOICING", body: `<p>Invoices carry the commercial and tax particulars, reference the quotation/Agreement/SOW, and state the due date.</p>` },
    { title: "14. LATE PAYMENT", body: `<p>Reasonable contractual interest or a late-payment charge may be specified. The Company may suspend services for overdue undisputed invoices after written notice.</p>` },
  ], 2, termsRunningHead);

  const page3 = clausePage([
    { title: "15. DISPUTED INVOICES", body: `<p>A written, genuine dispute notice must be given. Undisputed portions of an invoice remain payable.</p>` },
    { title: "16. EXPENSES", body: `<p>Pre-approved expenses and third-party charges are reimbursed where stated. Material unplanned expenses require written approval.</p>` },
    { title: "17. REFUND & CANCELLATION", body: `<p>Cancellation and refunds are per the SOW. Completed work and non-cancellable costs remain payable; refunds are subject to law.</p>` },
    { title: "18. SUSPENSION", body: `<p>The Company may suspend services for material non-payment, lack of cooperation, security risk, unlawful instructions or material breach, after reasonable notice.</p>` },
    { title: "19. TESTING & ACCEPTANCE", body: `<p>Acceptance follows the period in the SOW. The Client reports material non-conformity; the Company addresses confirmed in-scope defects. Acceptance is not unreasonably withheld.</p>` },
    { title: "20. DEEMED ACCEPTANCE", body: `<p>Counsel may select a deemed-acceptance mechanism in the SOW, subject to law and clear criteria.</p>` },
    { title: "21. BUG-FIX SUPPORT", body: `<p>Support duration and response are per the SOW, covering reproducible defects. New features, redesigns, Client modifications and third-party failures are excluded.</p>` },
    { title: "22. CLIENT MATERIALS", body: `<p>Client Materials remain the Client's property. The Client grants a limited right to use them to perform the Services and warrants it has the necessary rights and permissions.</p>` },
    { title: "23. BACKGROUND IP", body: `<p>Each party retains its pre-existing IP. The Company retains pre-existing and reusable frameworks, libraries, generic code, templates, tools, methods and know-how.</p>` },
    { title: "24. PROJECT IP", body: `<p>The SOW states whether project IP is assigned or licensed. A copyright assignment should identify the work, rights, duration, territory and consideration.</p>` },
    { title: "25. THIRD-PARTY & OPEN-SOURCE IP", body: `<p>Third-party and open-source components remain subject to their applicable licences. The Company does not transfer rights it does not own.</p>` },
    { title: "26. PORTFOLIO", body: `<p>Public use of the Client's name, logos or screenshots is subject to the SOW or written permission. No unauthorised disclosure of confidential or personal data.</p>` },
    { title: "27. CONFIDENTIALITY", body: `<p>Each party uses reasonable care, uses Confidential Information only for this project, and observes the standard exclusions: public, already known, independently developed or lawfully received information.</p>` },
    { title: "28. RETURN / DELETION", body: `<p>On completion or termination, each party returns or securely deletes Confidential Information on request, subject to retention requirements.</p>` },
  ], 3, termsRunningHead);

  const page4 = clausePage([
    { title: "29. DATA PROTECTION", body: `<p>Roles, purposes, instructions, security, retention and incident responsibilities are documented in the SOW and/or a DPA where required.</p>` },
    { title: "30. SECURITY", body: `<p>The Company applies reasonable safeguards. Credentials are shared via secure channels and used for authorised purposes only.</p>` },
    { title: "31. SECURITY INCIDENTS", body: `<p>The parties notify each other of security incidents without undue delay and cooperate on containment and remediation.</p>` },
    { title: "32. DATA LOCATION & RETENTION", body: `<p>Hosting region, retention, deletion and regulatory control follow the SOW where required.</p>` },
    { title: "33. REPRESENTATIONS", body: `<p>Each party has authority to enter this Agreement and its performance will not knowingly violate other obligations.</p>` },
    { title: "34. LIMITED WARRANTY", body: `<p>The Company warrants reasonable skill and care and material conformity at acceptance. It does not guarantee revenue, rankings, leads, volume or uninterrupted third-party services.</p>` },
    { title: "35. DISCLAIMER", body: `<p>No implied warranty exists beyond the express warranties in this Agreement and mandatory legal rights.</p>` },
    { title: "36. LIMITATION OF LIABILITY", body: `<p>Counsel should insert an aggregate cap on liability. Enforceability and mandatory-law exceptions should be reviewed.</p>` },
    { title: "37. EXCLUDED LOSSES", body: `<p>The parties may exclude indirect, incidental, special, consequential and punitive damages, and lost profits, revenue, goodwill or opportunity, subject to counsel review.</p>` },
    { title: "38. INDEMNITY", body: `<p>Indemnities are project-specific and counsel-reviewed: claim scope, notice, defence control, cooperation, exclusions and interaction with the liability cap.</p>` },
    { title: "39. TERMINATION FOR CAUSE", body: `<p>Either party may terminate for a material breach that remains uncured within a cure period. Termination for serious events may be included.</p>` },
    { title: "40. TERMINATION FOR CONVENIENCE", body: `<p>Where permitted, the SOW specifies the notice period, payment for completed work, committed costs, treatment of advances and handover.</p>` },
    { title: "41. EFFECT OF TERMINATION", body: `<p>Accrued payment obligations survive. Confidentiality, IP, data-protection, liability, payment and dispute provisions survive by their nature.</p>` },
    { title: "42. DISPUTE ESCALATION", body: `<p>Disputes are first referred to senior representatives for good-faith commercial resolution for a defined period.</p>` },
  ], 4, termsRunningHead);

  const page5 = clausePage([
    { title: "43. ARBITRATION", body: `<p>Where arbitration is selected, counsel specifies the seat/venue, number and appointment of arbitrators, language, governing law and costs, consistent with the Arbitration and Conciliation Act, 1996.</p>` },
    { title: "44. COURTS / JURISDICTION", body: `<p>Courts of a legally appropriate jurisdiction are selected; jurisdiction is not chosen for convenience.</p>` },
    { title: "45. ELECTRONIC CONTRACTING", body: `<p>Electronic execution is permitted where legally permitted. Electronic records and signatures are recognised under the Information Technology Act, 2000, subject to exclusions.</p>` },
    { title: "46. STAMP DUTY / EXECUTION", body: `<p>Stamp duty and execution formalities follow relevant state law. This template does not certify a stamp amount.</p>` },
    { title: "47. NOTICES", body: `<p>Formal notices are sent to the stated addresses or emails. Routine communication uses the agreed channels.</p>` },
    { title: "48. ASSIGNMENT", body: `<p>No materially prejudicial assignment without consent, except a permitted restructuring or succession.</p>` },
    { title: "49. FORCE MAJEURE", body: `<p>Neither party is liable for delay beyond reasonable control, subject to notice and mitigation.</p>` },
    { title: "50. SEVERABILITY & WAIVER", body: `<p>An invalid provision does not invalidate the remainder. A failure to enforce a right is not a waiver.</p>` },
    { title: "51. ENTIRE AGREEMENT", body: `<p>This Agreement, the SOW, the quotation and amendments supersede prior discussions and agreements.</p>` },
    { title: "52. AMENDMENTS", body: `<p>Material amendments must be in writing and accepted by the authorised representatives of both parties.</p>` },
    { title: "53. COUNTERPARTS", body: `<p>This Agreement may be executed in counterparts where legally permitted.</p>` },
    { title: "54. GOVERNING LAW", body: `<p>This Agreement is governed by the laws of India, subject to the selected dispute-resolution and jurisdiction provisions.</p>` },
  ], 5, termsRunningHead);

  // --- Page 6 — Schedule A -------------------------------------------------
  const scheduleFields: Array<{ label: string; value: string }> = [
    { label: "Project Name", value: project.name },
    { label: "Objective", value: project.objective },
    { label: "Deliverables", value: project.deliverables },
    { label: "Features Included", value: project.featuresIncluded },
    { label: "Features Excluded", value: project.featuresExcluded },
    { label: "Technology / Platforms", value: project.technology },
    { label: "Client Dependencies", value: project.clientDependencies },
    { label: "Milestones", value: project.milestones },
    { label: "Acceptance Criteria", value: project.acceptanceCriteria },
    { label: "Revision Allowance", value: project.revisionAllowance },
    { label: "Support Period", value: project.supportPeriod },
    { label: "IP Ownership / License", value: project.ipOwnership },
    { label: "Third-Party Costs", value: project.thirdPartyCosts },
    { label: "Payment Schedule", value: project.paymentSchedule },
    { label: "Cancellation Terms", value: project.cancellationTerms },
    { label: "Special Terms", value: project.specialTerms },
  ];

  const scheduleA = `
<div class="page">
  ${logoHtml()}
  <div class="running-head"><span class="running-title">SCHEDULE A — PROJECT STATEMENT OF WORK</span>PROJECT SOW - BLANK</div>
  <div class="header-rule"></div>
  <div class="band" style="padding:8pt 8pt">FIELD / PROJECT-SPECIFIC TERM</div>
  <table class="table sched-table" style="margin-top:8pt">
    <thead><tr><th style="width:5%">#</th><th style="width:30%">FIELD</th><th>PROJECT-SPECIFIC TERM</th></tr></thead>
    <tbody>
      ${scheduleFields.map((f, i) => `
      <tr>
        <td class="num">${i + 1}</td>
        <td style="font-weight:bold">${f.label}</td>
        <td style="min-width:280pt">${f.value}</td>
      </tr>`).join("")}
    </tbody>
  </table>
  <div class="footer"><span>ZEM Labs / Client Service Agreement - Counsel Review Draft</span><span>Page 6</span></div>
</div>`;

  // --- Page 7 — Schedule B + Execution -------------------------------------
  const checklist: string[] = [
    "Confirm the actual contracting party and ZEM Labs' legal/trading status.",
    "Confirm the authorised signatory and their authority.",
    "Confirm the SOW, deliverables and acceptance criteria.",
    "Confirm payment milestones, invoice terms and late-payment wording.",
    "Confirm GST/tax status and invoice treatment with a CA.",
    "Confirm applicable stamp duty and execution requirements.",
    "Confirm project-specific IP assignment/licence wording.",
    "Confirm third-party/open-source software obligations.",
    "Assess confidentiality, data-processing and security requirements.",
    "Assess the applicability of the Digital Personal Data Protection framework and whether a DPA/security schedule is required.",
    "Insert a project-appropriate liability cap and indemnity.",
    "Select an arbitration or court mechanism and fill the seat/jurisdiction.",
    "Confirm termination, refund and handover provisions.",
    "Confirm the e-signature method and record retention.",
  ];

  const scheduleB = `
<div class="page">
  ${logoHtml()}
  <div class="running-head"><span class="running-title">SCHEDULE B — COUNSEL CHECKLIST</span>COUNSEL / LAWYER REVIEW DRAFT</div>
  <div class="header-rule"></div>
  <div class="band" style="padding:8pt 8pt"># / COUNSEL REVIEW ITEM</div>
  <table class="table check-table" style="margin-top:8pt">
    <thead><tr><th style="width:5%">#</th><th>COUNSEL REVIEW ITEM</th><th style="width:14%">STATUS</th></tr></thead>
    <tbody>
      ${checklist.map((item, i) => `
      <tr>
        <td class="num">${i + 1}</td>
        <td>${item}</td>
        <td></td>
      </tr>`).join("")}
    </tbody>
  </table>

  <div style="font-size:16.5pt;font-weight:bold;color:var(--navy);margin-top:14pt">EXECUTION</div>
  <div class="band" style="background:var(--light-blue);color:var(--navy);padding:8pt 8pt">FOR ZEM LABS / FOR CLIENT</div>
  <div class="sig-row">
    <div class="sig-col exec-col">
      <p><strong>FOR ${company.name.toUpperCase()}</strong></p>
      <p>Legal / Contracting Name: <span class="underline" style="min-width:120pt">${company.legalName}</span></p>
      <p>Authorized Representative: <span class="underline" style="min-width:120pt">${company.authorizedSignatory}</span></p>
      <p>Designation: <span class="underline" style="min-width:120pt">${company.authorizedDesignation}</span></p>
      <p>Signature: <span class="underline" style="min-width:120pt"></span></p>
      <p>Date: <span class="underline" style="min-width:120pt">${company.signatureDate}</span></p>
    </div>
    <div class="sig-col exec-col">
      <p><strong>FOR ${client.legalName.toUpperCase()}</strong></p>
      <p>Legal Name: <span class="underline" style="min-width:120pt">${client.legalName}</span></p>
      <p>Authorized Representative: <span class="underline" style="min-width:120pt">${client.authorizedRepresentative || ""}</span></p>
      <p>Designation: <span class="underline" style="min-width:120pt">${client.designation || ""}</span></p>
      <p>Signature: <span class="underline" style="min-width:120pt"></span></p>
      <p>Date: <span class="underline" style="min-width:120pt"></span></p>
    </div>
  </div>

  <p style="font-size:6.7pt;color:var(--slate);margin-top:14pt;line-height:1.5">This draft deliberately leaves high-risk choices — liability cap, indemnity scope, arbitration seat, stamp duty, exact IP assignment and data-processing terms — for counsel to finalize.</p>

  <div class="footer"><span>ZEM Labs / Client Service Agreement - Counsel Review Draft</span><span>Page 7</span></div>
</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Client Service Agreement (Counsel Review) ${documentNumber}</title>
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
${scheduleA}
${scheduleB}
</body>
</html>`;
}
