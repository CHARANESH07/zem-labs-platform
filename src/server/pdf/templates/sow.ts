import { fontFaces, baseCss, logoHtml } from "@/server/pdf/shared";

interface SowData {
  documentNumber: string;
  today: string;
  company: any;
  client: any;
  project: any;
}

export function renderSowTemplate(data: SowData): string {
  const { documentNumber, today, company, client, project } = data;

  const fields: Array<{ label: string; value: string }> = [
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

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>SOW ${documentNumber}</title>
<style>
${fontFaces()}
${baseCss()}
  body{font-size:8pt}
  .page{width:595.3pt;height:841.9pt;padding:40pt 45.4pt;position:relative}
  .logo{top:45.9pt;left:51.4pt;width:110.5pt;height:72.8pt}
  .running-head{top:45.9pt}
  .table{font-size:7.5pt}
  .table th{padding:6pt 8pt;text-align:left;font-size:6.7pt}
  .table td{padding:6pt 8pt;font-size:8pt}
</style>
</head>
<body>
<div class="page">
  ${logoHtml()}
  <div class="running-head"><span class="running-title">SCHEDULE A — PROJECT STATEMENT OF WORK</span>SOW No.: <span class="underline">${documentNumber}</span> | Date: <span class="underline">${today}</span></div>

  <div class="header-rule"></div>

  <div class="info-box">
    <div class="info-row">
      <div><span class="info-label">SOW No.:</span> <span class="info-value underline">${documentNumber}</span></div>
      <div><span class="info-label">Date:</span> <span class="info-value underline">${today}</span></div>
      <div><span class="info-label">Client:</span> <span class="info-value underline">${client.legalName}</span></div>
    </div>
  </div>

  <table class="table">
    <thead><tr><th style="width:5%">#</th><th style="width:30%">FIELD</th><th>PROJECT-SPECIFIC TERM</th></tr></thead>
    <tbody>
      ${fields.map((f, i) => `
      <tr>
        <td class="num">${i + 1}</td>
        <td style="font-weight:bold">${f.label}</td>
        <td style="min-width:280pt">${f.value}</td>
      </tr>`).join("")}
    </tbody>
  </table>

  <div class="footer"><span>${company.name} | ${company.tagline}</span><span>${company.email} | ${company.website}</span></div>
</div>
</body>
</html>`;
}