# ZEM Labs — Client Document Templates: Reverse-Engineering Specification

**Status:** Captured from the 5 PDFs **currently on disk** (verified 2026-08-12). The current files override every earlier PDF version, earlier prompt, and any generic design assumption.
**Scope:** Exact layout, labels, wording, content structure, typography and visual system of every ZEM Labs client-facing PDF template — plus the formal template specs, field-mapping, fidelity-quirk and QA requirements needed to build a production document-automation platform.

> **Authority rule:** When anything conflicts (older PDF, earlier prompt, generic assumption, this document) the **current uploaded PDF wins**. Differences must be documented, not silently reconciled.

---

## 1. Source files

All files are A4 portrait, generated as HTML printed to PDF. The five reference files in `New folder` (current MD5 recorded for versioning/QA):

| # | File | Pages | MD5 (current) | Role |
|---|------|-------|---------------|------|
| 1 | `ZEM_Labs_Example_Document_Pack.pdf` | 6 | `05ce44c3617767c84326a537c9a589fa` | Filled **reference example** of a complete client file (Quotation → Agreement → Invoice → Receipt). All content fictional. |
| 2 | `ZEM_Labs_Client_Agreement_Professional_Blank.pdf` | 6 | `9bf93588947d3e9528cc08ee24989848` | **Blank master agreement** (33 clauses) for filling per-project. |
| 3 | `ZEM_Labs_Client_Agreement_Lawyer_Review_Version_FIXED.pdf` | 6 | `f06dfc5c20e8681e837a5ff4555c1d82` | **Counsel/lawyer review draft** of the master agreement (54 clauses + Schedule A SOW + Schedule B counsel checklist). |
| 4 | `ZEM_Labs_Invoice_Blank.pdf` | 1 | `5d0923456a07cf48d2f43a10e9797ba7` | **Blank invoice** with blank/underline fields. |
| 5 | `ZEM_Labs_Payment_Receipt_Blank.pdf` | 1 | `c3e5cc1e3d6755e22d1c33239103d99d` | **Blank payment receipt** with blank/underline fields. |

**Operational note:** These files are *living* documents — they have been regenerated/edited during development (older extractions of the same filenames showed `{{...}}` placeholder syntax and different clause layouts). The **current regeneration uses underline-blank fields**, and that is the authoritative representation. Any spec update must re-extract from the current PDFs.

### 1.1 Field representation — underline-blank style (current)

The current Professional Agreement, Lawyer Review Agreement, Invoice and Receipt represent fillable fields as **underline blanks** (`____________________`), NOT `{{...}}` tokens. Example current visual: `Agreement No.: ____________________`.

- Internal implementation may use `{{client.legalName}}`-style data bindings in the HTML/template layer.
- The **final PDF must visually reproduce the current PDF**, including the underline-blank representation for fields that may remain empty.
- `{{...}}` must **never** leak into the final PDF unless the source PDF itself visibly contains it (it does not).
- When data exists, insert the value in the correct location while preserving surrounding structure. When data is absent, **preserve the blank/underline** — do not invent `N/A`, `Unknown`, `-`, or `None` unless a business rule explicitly requires it.

---

## 2. Global design system

### 2.1 Page geometry
- Page size: **595.3 × 841.9 pt** (A4).
- Content column: left edge **x = 45.4**, right edge **x = 549.9** → content width **504.5 pt**.
- Left text margin: **x ≈ 51.4** (small variations 50–52.4 appear for table numerals / table labels).
- Right column (side-by-side blocks): second column starts at **x ≈ 304–306**.
- Two-column layout used throughout (label column / value column; left block / right block).

### 2.2 Colors (exact)
| Name | Hex | Use |
|------|-----|-----|
| Navy | `#0b1f3a` | Section header bands (FROM/CLIENT, PAYMENT INFORMATION, table column-header bands), 16.5–17pt document titles |
| Blue | `#1565d8` | Accent: numbered clause headings (9.5–10.5pt bold), RECEIVED FROM / RECEIPT CONFIRMATION headings, band/box border strokes, cover list box border |
| Light blue | `#eef4ff` | Reference-field boxes, totals boxes, cover "example client" box, signature band, receipt band |
| Slate gray | `#667085` | All small labels, running heads, meta lines, footers |
| Body navy | `#172033` | Body text, field labels inside bands/blocks |
| Border gray | `#cbd5e1` (example pack) / `#cdd6e2` (blanks) | Hairline table dividers |
| Black | `#000000` | Table numerals (rendered in Helvetica) |

### 2.3 Fonts
- **DejaVuSans** — body text, labels (8.0–8.3 pt body; 6.5–7.5 pt labels).
- **DejaVuSans-Bold** — section headings, running heads, big titles, section labels inside bands.
- **Helvetica** — table content numerals and monospace-ish table values (10 pt, black).
- **ZapfDingbats** — the **₹ (rupee) glyph** in table amounts extracts as ZapfDingbats `I`. Visually it is the rupee sign ₹; extraction artifacts show `I` (layout mode) or `?` (text mode). Any reproduction must use a ₹-capable font and verify glyph coverage.

### 2.4 Logo
- Single shared raster image (xref 3), **1254 × 1254 px** RGB PNG, white background, dark-navy + blue mark.
- Placed top-left:
  - Example pack / lawyer review: **(51.4, 45.9)–(161.9, 118.7)** ≈ 110.5 × 72.8 pt.
  - Professional blank / invoice blank / receipt blank: **(51.4, 48.7)–(170.4, 127.3)** ≈ 119 × 78.6 pt.
#### 2.4.1 Logo / header / footer presence — page-by-page (current PDFs)

This is a **documented current-PDF characteristic**, reproduced as-is unless a deliberate design change is requested.

| File | Pages with logo | Running head (top) | Footer |
|------|-----------------|--------------------|--------|
| Example pack | 1, 2, 3, 5, 6 (absent p4) | p1: `EXAMPLE DOCUMENT PACK` / `FICTIONAL EXAMPLE - NOT FOR CLIENT USE`; p2–6: `ZEM Labs / Example Document - For Understanding Only` + `Page N` | `ZEM Labs / Example Document - For Understanding Only` + `Page N` (6.2 pt) |
| Professional blank | 1, 2, 3, 4, 5 (absent p6) | p1: `CLIENT SERVICE AGREEMENT` + `Agreement No.: ____`; p2–4: `CLIENT SERVICE AGREEMENT — TERMS & POLICIES` + `Agreement No.: ____`; p5: `CLIENT SERVICE AGREEMENT — FINAL TERMS` + `Agreement No.: ____`; p6: none | Standard two-part footer (6.5 pt) |
| Lawyer review | 1, 5, 6 (absent p2–4) | `CLIENT SERVICE AGREEMENT` + `COUNSEL / LAWYER REVIEW VERSION` (p1); clauses pages have no running head; p5: `SCHEDULE A` / `PROJECT SOW - BLANK`; p6: `SCHEDULE B` / `COUNSEL CHECKLIST` | `ZEM Labs / Client Service Agreement - Counsel Review Draft` + `Page N` (6.2 pt) |
| Invoice blank | 1 | `INVOICE` + `Invoice No.: ____ \| Invoice Date: ____ \| Due Date: ____` | Standard two-part footer (6.5 pt) |
| Receipt blank | 1 | `PAYMENT RECEIPT` + `Receipt No.: ____ \| Receipt Date: ____` | Standard two-part footer + centered contact strip |

- Page 1 carries the logo and a document-type running head on every file.
- Subsequent pages differ per template (see table). Reproduce the current authoritative structure; do not force-apply a uniform header/logo across pages.

### 2.5 Footer (all pages, both document families)
- Positioned at **y ≈ 815.7** (base), 6.2–6.5 pt, slate `#667085`, DejaVuSans.
- Left: **`ZEM Labs  |  Building Intelligent Solutions`** (x = 45.4).
- Right: **`connect@zemlabs.in  |  www.zemlabs.in`** (x ≈ 419.0).
- Exception — the two *agreement* documents and the example pack use a different footer:
  - Example pack: left `ZEM Labs / Example Document - For Understanding Only` (x=45), right `Page N` (x≈529), 6.2 pt.
  - Lawyer review: left `ZEM Labs / Client Service Agreement - Counsel Review Draft` (x=45), right `Page N` (x≈529), 6.2 pt.
  - Professional blank: keeps the standard two-part footer above.

### 2.6 Repeated components
- **Section header band (label band):** navy `#0b1f3a` fill, blue `#1565d8` stroke. Height **21 pt** for simple two-label bands (FROM/CLIENT, PAYMENT TERMS, etc.), **25.5 pt** for table column-header bands. Label text 6.7–7.2 pt slate gray.
- **Info/reference box:** light-blue `#eef4ff` fill, blue stroke, variable height. Holds reference fields (Quotation No., Agreement No., etc.).
- **Totals box:** light-blue `#eef4ff` fill, blue stroke. Rows: Subtotal / GST / TOTAL (or AMOUNT DUE / GRAND TOTAL).
- **Signature block:** band + two side-by-side columns (FOR ZEM LABS / FOR CLIENT), each with Name / Designation / Signature / Date.
- **Table hairline dividers:** 0.35–0.6 pt, gray.
- **Band/box stroke widths:** 0.5–1.2 pt blue.

---

## 3. Template 1 — `ZEM_Labs_Example_Document_Pack.pdf` (6 pages)

Fictional filled example. Running header top-right: `EXAMPLE DOCUMENT PACK` / `FICTIONAL EXAMPLE - NOT FOR CLIENT USE` (7.2 pt slate). Footer: `ZEM Labs / Example Document - For Understanding Only` + `Page N`. Logo on pages 1,2,3,5,6 (not p4).

### Page 1 — Cover
- **Title** `HOW A REAL ZEM LABS CLIENT FILE COULD LOOK` — 17 pt DejaVuSans-Bold, navy `#0b1f3a`, x=51.4, y=147.
- **Light-blue box** (45.4, 172.1, 172.9, 325.1) — narrow (~127.5 pt wide) list box with blue `#1565d8` stroke. Inside, label/value pairs:
  - `Example Client` (6.7 slate, x=52.4) → `Apex Retail Solutions` (8 pt body, x≈180)
  - `Example Project` → `Apex Retail Website & Admin Dashboard`
  - `Quotation` → `ZEM-QTN-2026-001`
  - `Agreement` → `ZEM-AGR-2026-001`
  - `Invoice` → `ZEM-INV-2026-001`
  - `Receipt` → `ZEM-REC-2026-001`
- **Warning paragraph** (6.7 pt slate, x=51.4, y≈347):
  > Important: Every name, address, amount, tax detail, bank detail and signature in this pack is fictional. This PDF is only to show you how to fill the blank ZEM Labs templates. Do not send it to a real client.

### Page 2 — Quotation (`ZEM-QTN-2026-001`)
- Running head: `QUOTATION` (right, y≈72). Meta line: `Quotation No.: ZEM-QTN-2026-001 | Date: 10 August 2026 | Valid Until: 24 August 2026`.
- **FROM / CLIENT band** (45.4, 139.7, 549.9, 160.7) — navy, 21 pt.
  - FROM block (x=52): `ZEM Labs` (bold 8 pt), `Email: connect@zemlabs.in`, `Phone: +91 90000 11111`, `GSTIN: Not applicable / not registered`.
  - CLIENT block (x=305): `Apex Retail Solutions` (bold), `42, 5th Main Road, Indiranagar, Bengaluru, Karnataka 560038`, `Contact: Rahul Sharma`, `Email: rahul@apexretail.example`, `Phone: +91 90000 00000`, `GSTIN: 29AAAAA0000A1Z5`.
- **Table header band** (45.4, 264.6, 549.9, 290.1) — navy, 25.5 pt. Columns: `#` | `SERVICE / DELIVERABLE` | `QTY` | `RATE` | `AMOUNT`.
- **4 line items** (10 pt Helvetica, black; ₹ glyph preceding rate/amount):
  1. `Responsive business website` — qty 1 — ₹35,000 — ₹35,000
  2. `Admin dashboard` — qty 1 — ₹15,000 — ₹15,000
  3. `Deployment & basic setup` — qty 1 — ₹5,000 — ₹5,000
  4. `30-day bug-fix support` — qty 1 — ₹4,000 — ₹4,000
- **Totals box** (45.4, 414.8, 549.9, 482.8) light blue: `Subtotal` ₹59,000 / `GST` ₹0 / `TOTAL` ₹59,000. (Note: the TOTAL value appears in extraction as literal `<b>59,000</b>` — an HTML `<b>`-tag leakage artifact in the source; the *visual* output is the number only.)
- **PAYMENT TERMS / TERMS band** (45.4, 494.2, 549.9, 515.2) navy.
  - Left (PAYMENT TERMS): `50% advance: ₹29,500`, `50% final: ₹29,500`, `Final payment due before final handover.`, `Quotation valid for 14 days.`, `Work outside scope requires approval.`, `Third-party costs are extra unless stated.`, `Timeline begins after advance and required inputs.`
  - Right (TERMS): `Quotation valid for 14 days.`, `Work outside scope requires approval.`, `Third-party costs are extra unless stated.`, `Timeline begins after advance and required inputs.`
- **Sign-off:** `Prepared by: ZEM Labs`, `Authorized by: ______________________________` (8 pt body).

### Page 3 — Client Service Agreement (simplified example)
- Meta: `CLIENT SERVICE AGREEMENT` / `Agreement No.: ZEM-AGR-2026-001 | Effective Date: 10 August 2026`.
- Title: `Example - Filled for Understanding` (17 pt navy).
- **SERVICE PROVIDER / CLIENT band** (45.4, 157.9, 549.9, 178.9) navy 21 pt.
  - ZEM Labs: `Contracting Name: ____________________`, `Email: connect@zemlabs.in`.
  - Apex: `Authorized Representative: Rahul Sharma`, `Address: 42, 5th Main Road, Indiranagar, Bengaluru, Karnataka 560038`, `Email: rahul@apexretail.example`.
- **12 short clauses** (10.5 pt blue bold headings, 8 pt body):
  1. `Scope` — design & develop responsive business website and admin dashboard per accepted quotation and SOW.
  2. `Timeline` — Estimated delivery: 4 weeks from receipt of advance payment and required Client materials.
  3. `Fees` — Total project fee: ₹59,000. Payment: 50% advance (₹29,500) and 50% final payment (₹29,500).
  4. `Client Responsibilities` — Client will provide logo, content, product/service information, approvals and required access in a timely manner.
  5. `Changes` — Features outside the agreed scope require written approval and may change price and delivery date.
  6. `Acceptance` — Client will review the delivered work and report material in-scope defects during the agreed review period.
  7. `Intellectual Property` — Project-specific ownership/licensing shall follow the accepted SOW and becomes effective subject to the agreed payment terms.
  8. `Confidentiality` — Both parties will keep non-public project and business information confidential.
  9. `Support` — ZEM Labs will provide 30 days of included bug-fix support after final delivery. New features are not included.
  10. `Third-Party Services` — Domain, hosting, paid APIs, plugins and other third-party charges are payable by the Client unless included in the quotation.
  11. `Cancellation` — Cancellation and refund treatment will follow the agreed quotation/SOW and applicable law.
  12. `Governing Law` — Governed by the laws of India, with dispute resolution/jurisdiction as stated in the final signed agreement.
- `SIGNATURES` (17 pt navy) + **band** (45.4, 722.4, 549.9, 743.4) light-blue with `FOR ZEM LABS` / `FOR CLIENT` (6.7 slate).

### Page 4 — Signature continuation
- Side-by-side signature blocks: left column blank (`Name: ____`, `Designation: ____`, `Signature: ____`, `Date: ____`), right column filled (`Rahul Sharma` / `Director / Authorized Representative` / blank signature / `Date: 10 August 2026`).
- Note line (6.7 slate): `This page is a simplified example. The actual lawyer-reviewed master agreement should be used for real contracts.`
- No logo on this page.

### Page 5 — Invoice (`ZEM-INV-2026-001`)
- Meta: `Invoice No.: ZEM-INV-2026-001 | Invoice Date: 10 August 2026 | Due Date: 10 August 2026`.
- **FROM / BILL TO band** (45.4, 139.7, 549.9, 160.7).
  - FROM: `ZEM Labs`, `Email: connect@zemlabs.in`, `GST status: Not registered (example)`.
  - BILL TO: `Apex Retail Solutions`, `42, 5th Main Road, Indiranagar, Bengaluru, Karnataka 560038`, `Contact: Rahul Sharma`, `Email: rahul@apexretail.example`.
- **Reference box** (45.4, 241.6, 549.9, 292.6) light blue, 10 pt Helvetica: `Quotation No.` → `ZEM-QTN-2026-001`, `Agreement No.` → `ZEM-AGR-2026-001`, `Project` → `Apex Retail Website & Admin Dashboard`, `Payment` → `50% Advance`.
- **Table header band** (45.4, 303.9, 549.9, 329.4): `#` | `DESCRIPTION` | `QTY` | `RATE` | `AMOUNT`.
- 1 line item: `50% project advance` — qty 1 — ₹29,500 — ₹29,500.
- **Totals box** (45.4, 363.5, 549.9, 442.8): `Subtotal` ₹29,500 / `GST` ₹0 / `AMOUNT DUE` ₹29,500.
- **PAYMENT DETAILS / NOTES band** (45.4, 457.0, 549.9, 475.0) navy 18 pt.
  - PAYMENT DETAILS: `Account Name: ZEM Labs`, `Bank: Example Bank`, `A/C No.: 000000000000`, `IFSC: EXMP0000000`, `UPI: zemlabs@example`.
  - NOTES: `Payment against quotation ZEM-QTN-2026-001.`, `This is a fictional example; do not use these bank details.`
- `Authorized by: ZEM Labs` / `Signature: ______________________________`.

### Page 6 — Payment Receipt (`ZEM-REC-2026-001`)
- Meta: `Receipt No.: ZEM-REC-2026-001 | Receipt Date: 10 August 2026`.
- `Received from` (10 pt blue bold) + client block: `Apex Retail Solutions`, `42, 5th Main Road, Indiranagar, Bengaluru, Karnataka 560038`, `Contact: Rahul Sharma / rahul@apexretail.example`.
- **PAYMENT INFORMATION / DETAIL band** (45.4, 206.6, 549.9, 232.1) navy 25.5 pt.
- **Payment detail table** (10 pt Helvetica; ₹ prefix on amounts):
  - `Amount Received` → ₹29,500
  - `Amount in Words` → `Rupees Twenty-Nine Thousand Five Hundred Only`
  - `Payment Method` → `Bank Transfer`
  - `Transaction / UTR Reference` → `EXAMPLE-UTR-001`
  - `Payment Date` → `10 August 2026`
  - `Against Invoice No.` → `ZEM-INV-2026-001`
  - `Against Agreement No.` → `ZEM-AGR-2026-001`
  - `Project Name` → `Apex Retail Website & Admin Dashboard`
  - `Balance Outstanding` → ₹29,500
- `Receipt Confirmation` (10 pt blue bold): `This receipt acknowledges the fictional example payment received against the referenced invoice/project.`
- **RECEIVED BY - ZEM LABS / CLIENT ACKNOWLEDGEMENT band** (45.4, 596.2, 549.9, 614.2) light-blue 18 pt.
  - Left: `Name: ____`, `Signature: ____`, `Date: 10 August 2026`.
  - Right: `Name: Rahul Sharma`, `Signature: ____`, `Date: 10 August 2026`.
- Centered notice (7.2 pt slate): `FICTIONAL EXAMPLE - NOT A VALID TAX INVOICE, RECEIPT OR CONTRACT`.

---

## 4. Template 2 — `ZEM_Labs_Client_Agreement_Professional_Blank.pdf` (6 pages)

Blank master agreement, 33 clauses. Running head top-right: `CLIENT SERVICE AGREEMENT` (p1) / `CLIENT SERVICE AGREEMENT — TERMS & POLICIES` (p2–4) / `CLIENT SERVICE AGREEMENT — FINAL TERMS` (p5) plus `Agreement No.: ____________________` (7.2 pt slate). Standard two-part footer. Logo on pages 1–5 (not p6).

### Page 1 — Cover
- Running head: `CLIENT SERVICE AGREEMENT` + `Agreement No.: ____________________` (top right).
- **Title:** `Professional Client Service Agreement` — 17 pt DejaVuSans-Bold navy, x=51.4, y≈150.
- **Reference box** (45.4, 171.6, 549.9, 222.6) light blue, 6.9 pt slate labels:
  - `Agreement No.` | `Effective Date`
  - `Quotation No.` | `Project / SOW No.`
- **SERVICE PROVIDER / CLIENT band** (45.4, 236.8, 549.9, 260.0) navy 23.2 pt.
- **Blocks** (8.1 pt body):
  - SERVICE PROVIDER: `ZEM Labs`, `Legal / Operating Name:`, `Address:`, `Email: connect@zemlabs.in`, `Phone:`, `GSTIN (if applicable):`.
  - CLIENT: `Legal Name:`, `Registered / Billing Address:`, `Authorized Representative:`, `Email:`, `Phone:`, `GSTIN (if applicable):`.
- **Clause heads** (10.5 pt blue bold):
  - `RECITALS / PURPOSE` — intro paragraph (engagement for technology/software/AI/automation/website/backend/analytics/design or related services; quotation and SOW form part of the Agreement when accepted by both Parties).
  - `1. DEFINITIONS` — Deliverables, Services, Client Materials, Third-Party Services.
  - `2. ORDER OF DOCUMENTS` — precedence: signed amendment > this Agreement > signed SOW > accepted quotation > approved written change requests.

### Page 2 — Terms & Policies (clauses 3–9)
- `3. SCOPE OF SERVICES` — only Services/Deliverables in SOW; out-of-scope work requires separate quotation or Change Request.
- `4. PROJECT TIMELINE & DEPENDENCIES` — dates in SOW are estimates unless fixed; delay causes; revised schedule on Client-caused delays.
- `5. CLIENT RESPONSIBILITIES` — accurate requirements, content, approvals, access, credentials, test data; legality/ownership of Client Materials; backups; designated approver.
- `6. FEES, TAXES & PAYMENT` — fees per accepted quotation/SOW; GST charged only where legally applicable and ZEM Labs actually registered; payment via method stated on invoice.
- `7. ADVANCE, MILESTONE & FINAL PAYMENT POLICY` — advance may be required; milestone payments due at milestone; final payment due before final production deployment / source-code transfer / handover; suspension for overdue undisputed invoices.
- `8. CHANGE REQUEST / OUT-OF-SCOPE POLICY` — written Change Request with price/schedule impact; approval before chargeable work; informal chat/call requests do not amend scope.
- `9. REVISION POLICY` — revision rounds per SOW; new direction/functionality/page/integration/redesign = scope change; unused revisions do not carry forward.

### Page 3 — (clauses 10–16)
- `10. TESTING & ACCEPTANCE POLICY` — review/testing period in SOW; report material defects in writing; acceptance does not waive undiscoverable defects.
- `11. SUPPORT & BUG-FIX POLICY` — limited post-delivery bug-fix period; coverage/exclusions; separate AMC for ongoing maintenance.
- `12. INTELLECTUAL PROPERTY — CLIENT MATERIALS` — remain Client's property; limited right to use to perform Services.
- `13. INTELLECTUAL PROPERTY — ZEM LABS MATERIALS` — ZEM Labs retains pre-existing/reusable materials; nothing transfers unless in writing.
- `14. PROJECT-SPECIFIC DELIVERABLES` — ownership/licensing per SOW; transfer effective only after full payment; OSS/third-party components keep their licenses.
- `15. CONFIDENTIALITY POLICY` — confidential info definition; standard exclusions; legally-required disclosure.
- `16. DATA PROTECTION & SECURITY POLICY` — reasonable measures; Client responsible for lawful bases; separate DPA/security schedule possible.

### Page 4 — (clauses 17–23)
- `17. THIRD-PARTY SERVICES POLICY` — fees payable by Client unless included; ZEM Labs not responsible for third-party changes/outages.
- `18. SECURITY & CREDENTIALS` — secure sharing; credentials for authorized purposes only; rotate after handover; no permanent production-password storage unless agreed.
- `19. WARRANTIES` — reasonable skill and care; no guaranteed commercial result/revenue/ranking; technology performance depends on external factors.
- `20. LIMITATION OF LIABILITY` — no indirect/incidental/special/consequential loss; parties should specify an aggregate cap in SOW; nothing excludes non-excludable liability.
- `21. CLIENT INDEMNITY` — Client responsible for claims from Client Materials, unlawful instructions, missing permissions, misuse; subject to ZEM Labs' own breach/negligence.
- `22. SUSPENSION OF SERVICES` — reasonable suspension after written notice for unpaid invoices, unavailable cooperation, or legal/security/safety concern; does not waive payment obligations.
- `23. TERMINATION` — material breach with cure period; Client cancellation per SOW; payment for completed work; return/delete Confidential Information subject to retention.

### Page 5 — Final Terms (clauses 24–33) + SIGNATURES
- `24. REFUND & CANCELLATION POLICY` — refunds per quotation/SOW and stage of work; completed work and non-refundable third-party costs not refundable; subject to mandatory consumer rights.
- `25. FORCE MAJEURE` — events beyond reasonable control; notice + mitigation.
- `26. NON-SOLICITATION / PERSONNEL` — any restriction must be in a separate reviewed clause; no broad restriction auto-created.
- `27. PORTFOLIO & PUBLICITY` — non-confidential project info/screenshots for portfolio only where permitted; no unauthorized disclosure of confidential/personal/credential/proprietary material.
- `28. NOTICES & COMMUNICATION` — formal notices to email/address; material changes in writing; routine communication via agreed channels.
- `29. ASSIGNMENT & SUBCONTRACTING` — no material assignment without consent; ZEM Labs may use employees/contractors/specialists while remaining responsible.
- `30. INDEPENDENT RELATIONSHIP` — independent contractors; no employment/agency/franchise/joint venture.
- `31. GOVERNING LAW & DISPUTE RESOLUTION` — laws of India; good-faith discussion; mediation/arbitration/court as agreed; `Jurisdiction: ______________________________, India.`
- `32. ENTIRE AGREEMENT & SEVERABILITY` — full agreement = this + SOW + quotation + amendments; severability; waiver not general.
- `33. AMENDMENTS` — material amendments in writing, accepted by authorized representatives.
- `SIGNATURES` (17 pt navy) at y≈760.8.

### Page 6 — Execution
- **Band** (45.4, 45.7, 549.9, 68.9) light-blue 23.2 pt with `FOR ZEM LABS` / `FOR CLIENT` (6.9 slate).
- **Blocks** (8.1 pt body), both columns: `Legal / Operating Name:` / `Legal Name:`, `Authorized Representative:`, `Designation:`, `Signature:`, `Date:`.
- **Legal review note** (6.9 pt slate, 3 lines): template is a practical starting point; before signing high-value, long-term, software/IP-heavy, data-processing or international contracts, have an Indian lawyer review the final agreement and project-specific SOW.

---

## 5. Template 3 — `ZEM_Labs_Client_Agreement_Lawyer_Review_Version_FIXED.pdf` (6 pages)

Counsel/lawyer review draft of the master agreement. Running head top-right: `CLIENT SERVICE AGREEMENT` + `COUNSEL / LAWYER REVIEW VERSION` (6.9 pt slate). Footer: `ZEM Labs / Client Service Agreement - Counsel Review Draft` + `Page N`. Logo on pages 1, 5, 6 (not 2–4). **54 numbered clauses** + Schedule A + Schedule B.

### Page 1 — Cover
- **Title:** `ZEM LABS - MASTER CLIENT SERVICES AGREEMENT` — 16.5 pt DejaVuSans-Bold navy.
- **Banner band** (45.4, 156.2, 549.9, 177.0) navy 20.8 pt with `LEGAL DRAFT - FOR LAWYER REVIEW` (6.7 slate).
- **Disclaimer** (7.7 pt body, 3 lines): professionally structured commercial contract template; not a government-issued form or legal opinion; final contracting party, stamp duty, tax treatment, IP, liability, dispute mechanism and project-specific terms must be confirmed by an Indian advocate/qualified legal professional before execution.
- **Reference box** (45.4, 232.1, 549.9, 300.2) light blue, 10 pt Helvetica labels, 6 fields in 2 columns:
  - `Agreement No.` | `Effective Date`
  - `Quotation No.` | `SOW No.`
  - `Client Reference` | `Version`
- **SERVICE PROVIDER / CLIENT band** (45.4, 311.5, 549.9, 332.3) navy 20.8 pt.
- **Blocks** (7.7 pt body): SERVICE PROVIDER — `ZEM Labs`, `Legal / Contracting Name:`, `Address:`, `Email: connect@zemlabs.in`, `Phone:`, `GSTIN, if applicable:`; CLIENT — `Legal Name:`, `Registered / Principal Address:`, `Authorized Representative:`, `Designation:`, `Email:`, `GSTIN, if applicable:`.
- **Preface heads** (9.5 pt blue bold):
  - `A. RECITALS` — Client wishes to procure technology and digital services; ZEM Labs agrees to provide Services in SOW and accepted quotation.
  - `B. LEGAL CAPACITY & AUTHORITY` — capacity/authority representation; trade-name vs entity note; ZEM Labs shall not be described as Pvt Ltd/LLP/partnership unless that status actually exists.
  - `C. DOCUMENT HIERARCHY` — signed amendment > this Agreement > SOW > quotation; Change Requests amend only stated scope.

### Page 2 — clauses 1–18
1. `DEFINITIONS` — Agreement, Client Materials, Deliverables, Services, Third-Party Services, Confidential Information.
2. `SCOPE OF SERVICES` — reasonable skill and care per SOW; nothing included unless expressly stated.
3. `STATEMENT OF WORK` — SOW should specify objectives, Deliverables, assumptions, exclusions, dependencies, acceptance criteria, milestones, fees, support, ownership/licensing, project-specific risk allocation.
4. `CLIENT COOPERATION` — timely access/content/credentials/approvals/decisions/test data; delay may extend schedule and add documented cost.
5. `PROJECT MANAGEMENT` — each Party nominates authorized project contact; instructions affecting scope/price/ownership/delivery/acceptance confirmed in writing.
6. `SUBCONTRACTING` — employees/contractors/specialist vendors subject to confidentiality/security obligations.
7. `CHANGE CONTROL` — written Change Request with change, fee impact, schedule impact; work begins after approval.
8. `REVISION POLICY` — revision rounds per SOW; new direction/functionality = Change Request.
9. `DELIVERY & HANDOVER` — delivery/deployment/source-code transfer/credentials/documentation per SOW and payment status.
10. `FEES` — per accepted quotation/SOW; exclusive of taxes and external costs unless stated.
11. `TAXES` — tax law compliance; GST only where legally applicable and ZEM Labs entitled/required; no GST representation unless registered.
12. `PAYMENT` — milestones/due dates per SOW; advance/milestone/final payment; handover conditional on amounts due where SOW so provides.
13. `INVOICING` — commercial and tax particulars; reference quotation/Agreement/SOW; due date stated.
14. `LATE PAYMENT` — reasonable contractual interest/late-payment charge may be specified; suspension for overdue undisputed invoices after written notice.
15. `DISPUTED INVOICES` — written genuine dispute notice; undisputed portions remain payable.
16. `EXPENSES` — pre-approved expenses/third-party charges reimbursed where stated; material unplanned expenses need written approval.
17. `REFUND & CANCELLATION` — per SOW; completed work/non-cancellable costs remain payable; refunds subject to law.
18. `SUSPENSION` — for material non-payment, lack of cooperation, security risk, unlawful instructions or material breach after reasonable notice.

### Page 3 — clauses 19–38
19. `TESTING & ACCEPTANCE` — acceptance period per SOW; report material non-conformity; ZEM Labs addresses confirmed in-scope defects; acceptance not unreasonably withheld.
20. `DEEMED ACCEPTANCE` — counsel may select a deemed-acceptance mechanism in the SOW, subject to law and clear criteria.
21. `BUG-FIX SUPPORT` — support duration/response per SOW; covers reproducible defects; excludes new features/redesigns/Client modifications/third-party failures.
22. `CLIENT MATERIALS` — remain Client's property; limited right to use to perform Services; Client warrants rights/permissions.
23. `BACKGROUND IP` — each Party retains pre-existing IP; ZEM Labs retains pre-existing/reusable frameworks, libraries, generic code, templates, tools, methods, know-how.
24. `PROJECT IP` — SOW states assignment or licence; copyright assignment should identify work, rights, duration, territory, consideration.
25. `THIRD-PARTY & OPEN-SOURCE IP` — remain subject to applicable licences; ZEM Labs does not transfer rights it does not own.
26. `PORTFOLIO` — public use of Client name/logos/screenshots subject to SOW or written permission; no unauthorized disclosure of confidential/personal data.
27. `CONFIDENTIALITY` — reasonable care; project-only use; standard exclusions (public, already known, independently developed, lawfully received).
28. `RETURN / DELETION` — on completion/termination, return or securely delete Confidential Information on request, subject to retention.
29. `DATA PROTECTION` — document roles/purposes/instructions/security/retention/incident responsibilities in SOW and/or DPA where required.
30. `SECURITY` — reasonable safeguards; credentials via secure channels; authorized purposes only.
31. `SECURITY INCIDENTS` — notify without undue delay; cooperate on containment/remediation.
32. `DATA LOCATION & RETENTION` — hosting region/retention/deletion/regulatory control per SOW where required.
33. `REPRESENTATIONS` — authority to enter; performance will not knowingly violate other obligations.
34. `LIMITED WARRANTY` — reasonable skill and care; material conformity at acceptance; no guarantee of revenue/rankings/leads/volume/uninterrupted third-party services.
35. `DISCLAIMER` — no implied warranty beyond express warranties and mandatory legal rights.
36. `LIMITATION OF LIABILITY` — counsel should insert aggregate cap; enforceability and mandatory-law exceptions reviewed.
37. `EXCLUDED LOSSES` — may exclude indirect/incidental/special/consequential/punitive damages and lost profits/revenue/goodwill/opportunity, subject to counsel review.
38. `INDEMNITY` — project-specific and counsel-reviewed (claim scope, notice, defence control, cooperation, exclusions, interaction with cap).

### Page 4 — clauses 39–54
- Continuation of indemnity guidance (2 lines), then:
39. `TERMINATION FOR CAUSE` — material breach + cure period; serious-event termination may be included.
40. `TERMINATION FOR CONVENIENCE` — if permitted, SOW specifies notice, payment for completed work, committed costs, advance treatment, handover.
41. `EFFECT OF TERMINATION` — accrued payment obligations survive; confidentiality/IP/data-protection/liability/payment/dispute survive by nature.
42. `DISPUTE ESCALATION` — good-faith commercial resolution via senior representatives for a defined period.
43. `ARBITRATION` — if selected, counsel specifies seat/venue/arbitrator number & appointment/language/governing law/costs consistent with the **Arbitration and Conciliation Act, 1996**.
44. `COURTS / JURISDICTION` — legally appropriate jurisdiction; not one chosen for convenience.
45. `ELECTRONIC CONTRACTING` — electronic execution permitted where legally permitted; e-records/e-signatures recognized under the **Information Technology Act, 2000**, subject to exclusions.
46. `STAMP DUTY / EXECUTION` — stamp duty/execution formalities per relevant state law; template does not certify a stamp amount.
47. `NOTICES` — formal notices to stated addresses/emails; routine communication via agreed channels.
48. `ASSIGNMENT` — no materially prejudicial assignment without consent, except permitted restructuring/succession.
49. `FORCE MAJEURE` — no liability for delay beyond reasonable control, subject to notice and mitigation.
50. `SEVERABILITY & WAIVER` — invalid provision does not invalidate the remainder; failure to enforce is not waiver.
51. `ENTIRE AGREEMENT` — Agreement + SOW + quotation + amendments supersede prior discussions.
52. `AMENDMENTS` — material amendments in writing, accepted by authorized representatives.
53. `COUNTERPARTS` — may be executed in counterparts where legally permitted.
54. `GOVERNING LAW` — laws of India, subject to selected dispute-resolution and jurisdiction provisions.

### Page 5 — Schedule A (Project SOW — Blank)
- Running head: `SCHEDULE A` / `PROJECT SOW - BLANK` (top right).
- **Band** (45.4, 132.2, 549.9, 149.0) navy with 2 columns: `FIELD` | `PROJECT-SPECIFIC TERM` (6.7 slate).
- **Two-column table** (7.7 pt body), left labels, right underscore blanks:
  - `Project Name` / `Objective` / `Deliverables` / `Features Included` / `Features Excluded` / `Technology / Platforms` / `Client Dependencies` / `Milestones` / `Acceptance Criteria` / `Revision Allowance` / `Support Period` / `IP Ownership / License` / `Third-Party Costs` / `Payment Schedule` / `Cancellation Terms` / `Special Terms`.

### Page 6 — Schedule B (Counsel Checklist) + Execution
- Running head: `SCHEDULE B` / `COUNSEL CHECKLIST`.
- **Band** (45.4, 132.2, 549.9, 149.0) navy: `#` | `COUNSEL REVIEW ITEM`.
- **14 checklist rows** (10 pt Helvetica numbers, 7.7 pt body):
  1. Confirm actual contracting party and ZEM Labs legal/trading status.
  2. Confirm authorized signatory and authority.
  3. Confirm SOW, deliverables and acceptance criteria.
  4. Confirm payment milestones, invoice terms and late-payment wording.
  5. Confirm GST/tax status and invoice treatment with CA.
  6. Confirm applicable stamp duty and execution requirements.
  7. Confirm project-specific IP assignment/licence wording.
  8. Confirm third-party/open-source software obligations.
  9. Assess confidentiality, data-processing and security requirements.
  10. Assess applicability of the Digital Personal Data Protection framework and whether a DPA/security schedule is required.
  11. Insert project-appropriate liability cap and indemnity.
  12. Select arbitration or court mechanism and fill seat/jurisdiction.
  13. Confirm termination, refund and handover provisions.
  14. Confirm e-signature method and record retention.
- `EXECUTION` (16.5 pt navy) then **band** (45.4, 464.3, 549.9, 485.1) light-blue 20.8 pt: `FOR ZEM LABS` | `FOR CLIENT`.
- **Blocks** (7.7 pt): `Legal / Contracting Name:` | `Legal Name:`, `Authorized Representative:`, `Designation:`, `Signature:`, `Date:`.
- **Drafting note** (6.7 slate): deliberately leaves high-risk choices — liability cap, indemnity scope, arbitration seat, stamp duty, exact IP assignment and data-processing terms — for counsel to finalize.

---

## 6. Template 4 — `ZEM_Labs_Invoice_Blank.pdf` (1 page)

Blank invoice. Standard footer. Logo p1. 7.5 pt slate running head `INVOICE` + meta line `Invoice No.: ____________________ | Invoice Date: ____________________ | Due Date: ____________________`.

- **FROM / BILL TO band** (45.4, 145.6, 549.9, 166.6) navy 21 pt.
  - FROM (8.2 pt): `ZEM Labs`, `Address:`, `Email: connect@zemlabs.in`, `Phone:`, `GSTIN:`.
  - BILL TO: `Legal Name:`, `Billing Address:`, `Contact Person:`, `Email:`, `Phone:`, `GSTIN:`.
- **Reference row** (7 pt slate, no band): `Quotation No.` | `Agreement No.` (y≈272); `Project Name` | `Payment Terms` (y≈297).
- **Table header band** (45.4, 324.3, 549.9, 349.8) navy 25.5 pt: `#` | `DESCRIPTION OF SERVICE` | `HSN/SAC*` | `QTY` | `RATE (₹)` | `AMOUNT (₹)`.
- **6 blank line-item rows** (10 pt Helvetica `1`–`6`, y 359→515, 31.2 pt apart).
- **Totals box** (45.4, 536.9, 549.9, 627.6) light blue, right-aligned 7.5 pt labels: `Subtotal` / `Discount` / `Tax (if applicable)` / `GRAND TOTAL`.
- **PAYMENT DETAILS / REFERENCE / NOTES band** (45.4, 641.8, 549.9, 662.8) navy 21 pt.
  - PAYMENT DETAILS: `Account Name:`, `Bank:`, `A/C No.:`, `IFSC:`, `UPI:`.
  - REFERENCE / NOTES: `Payment Due:`, `Payment Reference:`, `Notes:`.
- `Authorized By: ________________________________ Signature: ________________________________` (7 pt slate, y≈750.6).
- Footnote (7 pt slate, y≈771): `Tax/GST fields are to be completed only as applicable to ZEM Labs' actual registration and transaction.`

---

## 7. Template 5 — `ZEM_Labs_Payment_Receipt_Blank.pdf` (1 page)

Blank receipt. Standard footer + a centered contact strip (`ZEM Labs | connect@zemlabs.in | www.zemlabs.in`, 7.5 pt, y≈761). Logo p1. Running head `PAYMENT RECEIPT` + `Receipt No.: ____________________ | Receipt Date: ____________________`.

- `RECEIVED FROM` (10 pt blue bold, no band) + client fields (8.2 pt): `Client / Company Name:`, `Address:`, `Contact Person:` / `Email:`, `Phone:` / `GSTIN:`.
- **PAYMENT INFORMATION / DETAIL band** (45.4, 226.4, 549.9, 252.0) navy 25.6 pt.
- **Payment detail table** (9 rows, 8.2 pt, 34 pt apart, y 265→537): `Amount Received` / `Amount in Words` / `Payment Method` / `Transaction / UTR Reference` / `Payment Date` / `Against Invoice No.` / `Against Agreement No.` / `Project Name` / `Balance Outstanding (if any)`.
- `RECEIPT CONFIRMATION` (10 pt blue bold) + paragraph (8.2 pt): `This receipt acknowledges the payment received against the referenced invoice/project, subject to the applicable agreement and payment terms.`
- **RECEIVED BY - ZEM LABS / CLIENT ACKNOWLEDGEMENT band** (45.4, 654.6, 549.9, 677.6) navy 23 pt.
- **Signature blocks** (both columns, 8.2 pt): `Name:` / `Designation:` / `Signature:` / `Date:`.

---

## 8. Data model / field groups

The current PDFs use **blank/underline fields** (`____________________`) rather than `{{...}}` placeholders (older generations used `{{...}}` tokens). A reproduction pipeline should therefore treat each template as a set of **named fields** mapped from the labels. The canonical field groups, derived from the labels and the earlier placeholder syntax (the full DATABASE FIELD → INTERNAL VARIABLE → VISUAL FIELD → PAGE → SECTION → FORMATTER mapping is in **§11**):

| Group | Fields |
|-------|--------|
| `company` | name (`ZEM Labs`), legalName, address, email (`connect@zemlabs.in`), phone (`+91 90000 11111`), gstin (`Not applicable / not registered`), bankAccountName, bankName, bankAccountNumber, bankIfsc, bankUpi, authorizedSignatory, authorizedDesignation, signatureDate, tagline (`Building Intelligent Solutions`), website (`www.zemlabs.in`) |
| `client` | legalName, billingAddress, contactName, email, phone, gstin, authorizedRepresentative, representativeDesignation, acknowledgementDate |
| `project` | name, objective, deliverables, featuresIncluded, featuresExcluded, technology, clientDependencies, milestones, acceptanceCriteria, revisionAllowance, supportPeriod, ipOwnership, thirdPartyCosts, paymentSchedule, cancellationTerms, specialTerms, sowRef |
| `quotation` | number, date, validUntil, items (description/qty/rate/amount), subtotal, tax, total, paymentTerms |
| `agreement` | number, effectiveDate, quotationRef, sowRef, clauses |
| `invoice` | number, invoiceDate, dueDate, milestoneName, items, subtotal, discount, tax, grandTotal, paymentDetails, notes |
| `payment` | amount, amountInWords, method, utr, date, invoiceNumber, agreementNumber, projectName, balanceOutstanding |

**Numbering scheme (example values):** `ZEM-QTN-YYYY-XXXX`, `ZEM-AGR-YYYY-XXXX`, `ZEM-INV-YYYY-XXXX`, `ZEM-REC-YYYY-XXXX` where YYYY = year, XXXX = sequence.

---

## 9. Known fidelity quirks — policy and inventory

**Policy (from the spec amendment): do NOT silently "fix" current-PDF quirks.**
1. Verify whether the current source PDF visibly displays the quirk.
2. Determine whether it is an implementation artifact or part of the source template.
3. If removing it is **safe without changing intended visual appearance** → fix it.
4. If the source itself contains it and removing it would make output visually inconsistent with the authoritative template → **document it and preserve the source appearance**.

**Goal: faithful visual reproduction — not blind reproduction of broken HTML internals.**

### Quirk A — ₹ (Indian Rupee) glyph extraction
- The ₹ glyph extracts from the current PDFs as ZapfDingbats `I` (layout/dict mode) or `?` (text mode).
- **Visual appearance of ₹ is the primary fidelity requirement.** Incorrect text extraction does not imply the visual PDF is incorrect.
- Implementation should use an appropriate Unicode-compatible font/embedding where technically possible, then **verify the glyph visually renders as ₹**.
- If the target renderer reproduces the same extraction behavior, document it as a known compatibility/fidelity issue rather than changing the visual design.

### Quirk B — `<b>` tag leakage in totals
- The example-pack totals stream contains literal `<b>`…`</b>` fragments (e.g. `<b>59,000</b>`).
- The current source PDF **visually displays only the number** (the tags are a rendering-pipeline artifact in the text stream).
- Action: remove the leakage in the generator without changing the visual appearance (safe fix per policy above). Do not redesign the totals section.

### Quirk C — inconsistent logo-per-page behavior
- Logo/header presence differs per page and per template (see §2.4.1).
- Treat this as an **existing template characteristic**. Reproduce the current authoritative structure page-by-page unless a deliberate design correction is explicitly requested.

### Other fidelity notes
1. **En-dash / hyphen:** source mixes `—` (em dash) and `-` (hyphen) in running heads/bands (`PAYMENT TERMS` band vs `RECEIVED BY - ZEM LABS`). Preserve per-template as captured.
2. **Line-item row spacing:** invoice blank rows are 31.2 pt apart; receipt rows 34 pt; quotation example rows 31.4 pt.
3. **Bands:** label bands are 21 pt (simple) or 25.5 pt (table headers); execution/notice bands in the example pack are 18 pt and in blanks 21–23 pt. Border stroke 0.5–1.2 pt blue `#1565d8`.
4. **Font stack:** body/labels DejaVuSans; table values Helvetica 10 pt; big titles 16.5–17 pt DejaVuSans-Bold navy. If DejaVuSans is unavailable in the target renderer, substitute a metric-compatible sans but keep sizes identical.
5. **Whitespace/measurements:** all coordinates above are in PostScript points (1 pt = 1/72 in) from the PDF content stream, measured to the span's text origin; bands/boxes are rectangle bounds.
6. **"For Understanding Only" duplication:** earlier example-pack generations rendered the running header text twice in the stream (extraction duplicated lines). Current files do not. Do not reintroduce.
7. **Underline-blank preservation (§1.1):** when data is absent, keep the underline blank; never auto-fill `N/A` / `Unknown` / `-` / `None` unless a business rule explicitly requires it.

---

## 10. Formal template specifications

For every template, the implementation must be driven by a formal spec covering: **Document Type · Page Count · Page Size · Margins · Header · Footer · Logo · Typography · Colors · Tables · Sections · Fields · Dynamic Fields · Static Text · Signature Areas · Conditional Sections · Page Break Rules · Known Fidelity Quirks · Known Extraction Quirks**.

### 10.1 Example Document Pack
| Attribute | Value |
|---|---|
| Document Type | Example / reference pack (Quotation + Agreement + Invoice + Receipt) |
| Page Count | 6 |
| Page Size | A4 595.3 × 841.9 pt |
| Margins | Content x 45.4–549.9; text x ≈ 51.4; footer y ≈ 815.7 |
| Header | Running head top-right per page (see §2.4.1) |
| Footer | `ZEM Labs / Example Document - For Understanding Only` + `Page N` |
| Logo | Pages 1, 2, 3, 5, 6 (absent p4), top-left (51.4, 45.9)–(161.9, 118.7) |
| Typography | Titles 17 pt bold navy; body 8 pt `#172033`; labels 6.7–7.2 pt slate; table values Helvetica 10 pt black |
| Colors | §2.2 palette (navy bands, blue accents, light-blue boxes) |
| Tables | p2 quotation items (4 rows); p5 invoice items (1 row); p6 payment detail (9 rows) |
| Sections | p1 cover list; p2 quotation; p3–4 agreement + signatures; p5 invoice; p6 receipt |
| Dynamic Fields | All client/project/quotation/agreement/invoice/payment values (fictional here) |
| Static Text | All labels, clauses 1–12, warnings, footers, signatures headings |
| Signature Areas | p3–4 (FOR ZEM LABS / FOR CLIENT) |
| Conditional Sections | None (fixed filled example) |
| Page Break Rules | Fixed 1 doc per page (quotation p2, agreement p3–4, invoice p5, receipt p6) |
| Fidelity Quirks | ₹ extraction (Quirk A); `<b>` leakage in totals (Quirk B); logo absent p4 (Quirk C) |
| Extraction Quirks | ₹ → ZapfDingbats `I`/`?`; `<b>` fragments in totals stream |

### 10.2 Professional Client Service Agreement (Blank)
| Attribute | Value |
|---|---|
| Document Type | Master client service agreement (blank) |
| Page Count | 6 |
| Page Size | A4 595.3 × 841.9 pt |
| Margins | Content x 45.4–549.9; text x ≈ 51.4 |
| Header | Running head top-right: `CLIENT SERVICE AGREEMENT` / `— TERMS & POLICIES` / `— FINAL TERMS` + `Agreement No.: ____` |
| Footer | Standard two-part footer (6.5 pt) |
| Logo | Pages 1–5 (absent p6), (51.4, 48.7)–(170.4, 127.3) |
| Typography | Title 17 pt bold navy; clause heads 10.5 pt blue bold; body 8.1 pt `#172033`; labels 6.9–7.2 pt slate |
| Colors | §2.2 palette |
| Tables | None (blocks + reference box) |
| Sections | p1 cover (reference box, party blocks, recitals + clauses 1–2); p2–5 clauses 3–33; p5 SIGNATURES; p6 execution + legal-review note |
| Fields | Underline blanks for agreement no., effective date, quotation no., project/SOW no., all client fields, signatures |
| Dynamic Fields | agreement.number, agreement.effectiveDate, quotation.number, project.sowRef, client.*, company.authorizedSignatory/Designation/signatureDate |
| Static Text | All clause text (1–33 verbatim per §4), section labels, footer |
| Signature Areas | p5 `SIGNATURES` + p6 FOR ZEM LABS / FOR CLIENT blocks |
| Conditional Sections | None (fixed 33-clause structure) |
| Page Break Rules | p1 cover; p2 clauses 3–9; p3 clauses 10–16; p4 clauses 17–23; p5 clauses 24–33 + SIGNATURES; p6 execution |
| Fidelity Quirks | Underline-blank fields (preserve); logo absent p6 |
| Extraction Quirks | None beyond §9 notes |

### 10.3 Lawyer Review Agreement (FIXED)
| Attribute | Value |
|---|---|
| Document Type | Counsel / lawyer-review master agreement draft |
| Page Count | 6 |
| Page Size | A4 595.3 × 841.9 pt |
| Margins | Content x 45.4–549.9; text x ≈ 51.4 |
| Header | p1: `CLIENT SERVICE AGREEMENT` + `COUNSEL / LAWYER REVIEW VERSION`; p5: `SCHEDULE A` / `PROJECT SOW - BLANK`; p6: `SCHEDULE B` / `COUNSEL CHECKLIST`; clause pages no running head |
| Footer | `ZEM Labs / Client Service Agreement - Counsel Review Draft` + `Page N` |
| Logo | Pages 1, 5, 6 (absent p2–4), (51.4, 45.9)–(161.9, 118.7) |
| Typography | Title 16.5 pt bold navy; clause heads 9.5 pt blue bold; body 7.7 pt `#172033`; labels 6.7–6.9 pt slate; reference labels Helvetica 10 pt |
| Colors | §2.2 palette |
| Tables | p5 Schedule A (16 fields); p6 Schedule B (14 checklist rows) |
| Sections | p1 cover (disclaimer, reference box, party blocks, A–C preface); p2–4 clauses 1–54; p5 Schedule A SOW; p6 Schedule B + EXECUTION |
| Fields | Underline blanks for all reference fields, party blocks, SOW rows, signature blocks |
| Dynamic Fields | agreement.number, effectiveDate, quotation.number, sow.number, clientReference, version, client.*, project.* (SOW fields), signatures |
| Static Text | Disclaimers, all clause text 1–54, Schedule A field labels, Schedule B items 1–14, drafting note |
| Signature Areas | p6 EXECUTION (FOR ZEM LABS / FOR CLIENT) |
| Conditional Sections | None (fixed 54-clause + schedules structure) |
| Page Break Rules | p1 cover; p2 clauses 1–18; p3 clauses 19–38; p4 clauses 39–54; p5 Schedule A; p6 Schedule B + Execution |
| Fidelity Quirks | Underline-blank fields (preserve); logo absent p2–4 |
| Extraction Quirks | En-dash vs hyphen in running heads (preserve) |

### 10.4 Invoice (Blank)
| Attribute | Value |
|---|---|
| Document Type | Commercial invoice (blank) |
| Page Count | 1 |
| Page Size | A4 595.3 × 841.9 pt |
| Margins | Content x 45.4–549.9; text x ≈ 51.4–52.4 |
| Header | `INVOICE` + `Invoice No. / Invoice Date / Due Date` blanks (7–7.5 pt slate) |
| Footer | Standard two-part footer (6.5 pt) |
| Logo | Page 1, (51.4, 48.7)–(170.4, 127.3) |
| Typography | Body 8.2 pt `#172033`; labels 7–7.5 pt slate; table row numbers Helvetica 10 pt black |
| Colors | §2.2 palette |
| Tables | Line items (6 blank rows); totals box (Subtotal/Discount/Tax/GRAND TOTAL); reference row (Quotation No./Agreement No./Project Name/Payment Terms) |
| Sections | FROM/BILL TO blocks; reference row; line-item table; totals; PAYMENT DETAILS/REFERENCE & NOTES; authorized-by + signature; tax footnote |
| Fields | Underline blanks for invoice no., date, due date, client legal name/address/contact/email/phone/GSTIN, phone/GSTIN (provider), quotation/agreement no., project name, payment terms, 6 line items, totals, payment details, notes, authorized-by, signature |
| Dynamic Fields | invoice.number, invoice.invoiceDate, invoice.dueDate, client.*, quotation.number, agreement.number, project.name, invoice.paymentTerms, invoice.items[], invoice.subtotal, invoice.discount, invoice.tax, invoice.grandTotal, company.bank*, invoice.notes, invoice.authorizedBy |
| Static Text | `FROM`/`BILL TO`, column headers, `Subtotal`/`Discount`/`Tax (if applicable)`/`GRAND TOTAL`, `PAYMENT DETAILS`/`REFERENCE / NOTES`, footnote, label text |
| Signature Areas | `Authorized By: ____ Signature: ____` |
| Conditional Sections | GST rows only as applicable (footnote: complete tax fields only as applicable to ZEM Labs' actual registration) |
| Page Break Rules | Single page; line-item table must not overflow |
| Fidelity Quirks | Underline-blank fields (preserve) |
| Extraction Quirks | ₹ in `RATE (₹)`/`AMOUNT (₹)` column headers extracts as `?` |

### 10.5 Payment Receipt (Blank)
| Attribute | Value |
|---|---|
| Document Type | Payment receipt (blank) |
| Page Count | 1 |
| Page Size | A4 595.3 × 841.9 pt |
| Margins | Content x 45.4–549.9; text x ≈ 51.4–52.4 |
| Header | `PAYMENT RECEIPT` + `Receipt No. / Receipt Date` blanks |
| Footer | Standard two-part footer + centered contact strip `ZEM Labs \| connect@zemlabs.in \| www.zemlabs.in` |
| Logo | Page 1, (51.4, 48.7)–(170.4, 127.3) |
| Typography | Headings 10 pt blue bold; body 8.2 pt `#172033`; labels 7–7.5 pt slate |
| Colors | §2.2 palette |
| Tables | Payment detail (9 rows, 34 pt apart) |
| Sections | RECEIVED FROM block; PAYMENT INFORMATION/DETAIL table; RECEIPT CONFIRMATION; RECEIVED BY - ZEM LABS / CLIENT ACKNOWLEDGEMENT signature blocks |
| Fields | Underline blanks for receipt no., date, client name/address/contact/email/phone/GSTIN, all 9 payment rows, signature blocks |
| Dynamic Fields | receipt.number, receipt.date, client.*, payment.amount, payment.amountInWords, payment.method, payment.utr, payment.date, payment.invoiceNumber, payment.agreementNumber, payment.projectName, payment.balanceOutstanding, signatures |
| Static Text | Section headings, `RECEIPT CONFIRMATION` paragraph, labels, footer |
| Signature Areas | RECEIVED BY - ZEM LABS / CLIENT ACKNOWLEDGEMENT (Name/Designation/Signature/Date) |
| Conditional Sections | Balance Outstanding shown `(if any)` |
| Page Break Rules | Single page |
| Fidelity Quirks | Underline-blank fields (preserve) |
| Extraction Quirks | ₹ amounts extract as ZapfDingbats `I`/`?` |

---

## 11. Field-mapping specification

Format: **DATABASE FIELD → INTERNAL TEMPLATE VARIABLE → VISUAL PDF FIELD → PAGE → SECTION → FORMATTER**. This is the canonical mapping used by the generator; UI forms feed the database fields (§12 workflow).

### 11.1 Company (static provider info — ZEM Labs)
| DB field | Internal var | Visual PDF field | Page | Section | Formatter |
|---|---|---|---|---|---|
| `companies.name` | `company.name` | `ZEM Labs` | all | Party blocks / FROM | plain text |
| `companies.legal_name` | `company.legalName` | `Legal / Operating Name:` | Agr p1/p6 | Party / Execution | plain text |
| `companies.address` | `company.address` | `Address:` | all | Party blocks | plain text |
| `companies.email` | `company.email` | `Email: connect@zemlabs.in` | all | Party blocks | plain text |
| `companies.phone` | `company.phone` | `Phone:` | all | Party blocks | plain text |
| `companies.gstin` | `company.gstin` | `GSTIN: Not applicable / not registered` | Quo/Inv/Rec | Party blocks | plain text |
| `companies.bank_account_name` | `company.bankAccountName` | `Account Name:` | Inv/Rec | Payment Details | plain text |
| `companies.bank_name` | `company.bankName` | `Bank:` | Inv | Payment Details | plain text |
| `companies.bank_account_number` | `company.bankAccountNumber` | `A/C No.:` | Inv | Payment Details | plain text |
| `companies.bank_ifsc` | `company.bankIfsc` | `IFSC:` | Inv | Payment Details | plain text |
| `companies.bank_upi` | `company.bankUpi` | `UPI:` | Inv | Payment Details | plain text |
| `companies.authorized_signatory` | `company.authorizedSignatory` | `Authorized By:` / `Name:` | Quo/Inv/Rec/Agr | Signature areas | plain text |
| `companies.authorized_designation` | `company.authorizedDesignation` | `Designation:` | Agr p6/Rec | Signature areas | plain text |
| `companies.signature_date` | `company.signatureDate` | `Date:` | Agr p6 | Execution | `DD MMM YYYY` |
| `companies.tagline` | `company.tagline` | `Building Intelligent Solutions` | all | Footer | plain text |
| `companies.website` | `company.website` | `www.zemlabs.in` | all | Footer / contact strip | plain text |

### 11.2 Client
| DB field | Internal var | Visual PDF field | Page | Section | Formatter |
|---|---|---|---|---|---|
| `clients.legal_name` | `client.legalName` | client name blank/field | Quo p2, Agr p1/3, Inv, Rec | Party / BILL TO / RECEIVED FROM | plain text |
| `clients.billing_address` | `client.billingAddress` | `Address:`/`Billing Address:` | Quo p2, Agr p1/3, Inv, Rec | Party blocks | multiline plain text |
| `clients.contact_name` | `client.contactName` | `Contact: ` / `Contact Person:` | Quo p2, Inv, Rec | Party blocks | plain text |
| `clients.email` | `client.email` | `Email:` | Quo p2, Agr p1/3, Inv, Rec | Party blocks | plain text |
| `clients.phone` | `client.phone` | `Phone:` | Quo p2, Agr p1, Inv, Rec | Party blocks | plain text |
| `clients.gstin` | `client.gstin` | `GSTIN:` | Quo p2, Agr p1, Inv, Rec | Party blocks | plain text |
| `clients.authorized_representative` | `client.authorizedRepresentative` | `Authorized Representative:` | Agr p1/p3/p6, Rec | Party / Execution / ACK | plain text |
| `clients.representative_designation` | `client.representativeDesignation` | `Designation:` | Agr p6, Rec | Execution / ACK | plain text |
| `clients.acknowledgement_date` | `client.acknowledgementDate` | `Date:` (CLIENT ACKNOWLEDGEMENT) | Rec | ACK | `DD MMM YYYY` |

### 11.3 Project / SOW
| DB field | Internal var | Visual PDF field | Page | Section | Formatter |
|---|---|---|---|---|---|
| `projects.name` | `project.name` | `Project:` / `Project Name` | Inv, Rec, Example p1 | Reference / Payment info | plain text |
| `projects.objective` | `project.objective` | `Objective` | Agr Sched A | Schedule A | plain text |
| `projects.deliverables` | `project.deliverables` | `Deliverables` | Agr Sched A | Schedule A | plain text |
| `projects.features_included` | `project.featuresIncluded` | `Features Included` | Agr Sched A | Schedule A | plain text |
| `projects.features_excluded` | `project.featuresExcluded` | `Features Excluded` | Agr Sched A | Schedule A | plain text |
| `projects.technology` | `project.technology` | `Technology / Platforms` | Agr Sched A | Schedule A | plain text |
| `projects.client_dependencies` | `project.clientDependencies` | `Client Dependencies` | Agr Sched A | Schedule A | plain text |
| `projects.milestones` | `project.milestones` | `Milestones` | Agr Sched A | Schedule A | plain text |
| `projects.acceptance_criteria` | `project.acceptanceCriteria` | `Acceptance Criteria` | Agr Sched A | Schedule A | plain text |
| `projects.revision_allowance` | `project.revisionAllowance` | `Revision Allowance` | Agr Sched A | Schedule A | plain text |
| `projects.support_period` | `project.supportPeriod` | `Support Period` | Agr Sched A | Schedule A | plain text |
| `projects.ip_ownership` | `project.ipOwnership` | `IP Ownership / License` | Agr Sched A | Schedule A | plain text |
| `projects.third_party_costs` | `project.thirdPartyCosts` | `Third-Party Costs` | Agr Sched A | Schedule A | plain text |
| `projects.payment_schedule` | `project.paymentSchedule` | `Payment Schedule` | Agr Sched A | Schedule A | plain text |
| `projects.cancellation_terms` | `project.cancellationTerms` | `Cancellation Terms` | Agr Sched A | Schedule A | plain text |
| `projects.special_terms` | `project.specialTerms` | `Special Terms` | Agr Sched A | Schedule A | plain text |
| `projects.sow_ref` | `project.sowRef` | `Project / SOW No.` / `SOW No.` | Agr p1 | Reference box | plain text |

### 11.4 Quotation
| DB field | Internal var | Visual PDF field | Page | Section | Formatter |
|---|---|---|---|---|---|
| `quotations.number` | `quotation.number` | `Quotation No.:` | Quo p2, Agr p1, Inv | Meta / Reference | `ZEM-QTN-YYYY-XXXX` |
| `quotations.date` | `quotation.date` | `Date:` | Quo p2 | Meta | `DD MMM YYYY` |
| `quotations.valid_until` | `quotation.validUntil` | `Valid Until:` | Quo p2 | Meta | `DD MMM YYYY` |
| `quotation_items[]` | `quotation.items[]` | line-item rows | Quo p2 | Table | desc plain; qty int; rate/amount INR |
| `quotations.subtotal` | `quotation.subtotal` | `Subtotal` | Quo p2 | Totals | INR `₹` |
| `quotations.tax` | `quotation.tax` | `GST` | Quo p2 | Totals | INR `₹` |
| `quotations.total` | `quotation.total` | `TOTAL` | Quo p2 | Totals | INR `₹` |
| `quotations.payment_terms` | `quotation.paymentTerms` | `PAYMENT TERMS` block | Quo p2 | Payment terms | bullet plain text |

### 11.5 Agreement
| DB field | Internal var | Visual PDF field | Page | Section | Formatter |
|---|---|---|---|---|---|
| `agreements.number` | `agreement.number` | `Agreement No.:` | Agr p1–5 | Running head / Reference | `ZEM-AGR-YYYY-XXXX` |
| `agreements.effective_date` | `agreement.effectiveDate` | `Effective Date:` | Agr p1 | Reference box | `DD MMM YYYY` |
| `agreements.quotation_ref` | `agreement.quotationRef` | `Quotation No.` | Agr p1 | Reference box | plain text |
| `agreements.sow_ref` | `agreement.sowRef` | `Project / SOW No.` | Agr p1 | Reference box | plain text |
| `agreements.clauses` | `agreement.clauses` | Clauses 1–33 (Professional) / 1–54 (Lawyer) | Agr p1–5 / p1–4 | Body | verbatim static text |
| `agreements.version` | `agreement.version` | `Version` | Lawyer p1 | Reference box | plain text |
| `agreements.client_reference` | `agreement.clientReference` | `Client Reference` | Lawyer p1 | Reference box | plain text |

### 11.6 Invoice
| DB field | Internal var | Visual PDF field | Page | Section | Formatter |
|---|---|---|---|---|---|
| `invoices.number` | `invoice.number` | `Invoice No.:` | Inv | Meta | `ZEM-INV-YYYY-XXXX` |
| `invoices.invoice_date` | `invoice.invoiceDate` | `Invoice Date:` | Inv | Meta | `DD MMM YYYY` |
| `invoices.due_date` | `invoice.dueDate` | `Due Date:` | Inv | Meta | `DD MMM YYYY` |
| `invoices.milestone_name` | `invoice.milestoneName` | line-item description | Inv | Table | plain text |
| `invoices.subtotal` | `invoice.subtotal` | `Subtotal` | Inv | Totals | INR `₹` |
| `invoices.discount` | `invoice.discount` | `Discount` | Inv | Totals | INR `₹` (blank if 0/none) |
| `invoices.tax` | `invoice.tax` | `Tax (if applicable)` | Inv | Totals | INR `₹` |
| `invoices.grand_total` | `invoice.grandTotal` | `GRAND TOTAL` | Inv | Totals | INR `₹` |
| `invoices.payment_details` | `invoice.paymentDetails` | `PAYMENT DETAILS` | Inv | Payment details | company bank fields |
| `invoices.notes` | `invoice.notes` | `Notes:` | Inv | REFERENCE / NOTES | plain text |
| `invoices.authorized_by` | `invoice.authorizedBy` | `Authorized By:` | Inv | Signature | plain text |

### 11.7 Payment
| DB field | Internal var | Visual PDF field | Page | Section | Formatter |
|---|---|---|---|---|---|
| `payments.amount` | `payment.amount` | `Amount Received` | Rec | Payment information | INR `₹` |
| `payments.amount_in_words` | `payment.amountInWords` | `Amount in Words` | Rec | Payment information | capitalised words |
| `payments.method` | `payment.method` | `Payment Method` | Rec | Payment information | plain text |
| `payments.utr` | `payment.utr` | `Transaction / UTR Reference` | Rec | Payment information | plain text |
| `payments.date` | `payment.date` | `Payment Date` | Rec | Payment information | `DD MMM YYYY` |
| `payments.invoice_number` | `payment.invoiceNumber` | `Against Invoice No.` | Rec | Payment information | plain text |
| `payments.agreement_number` | `payment.agreementNumber` | `Against Agreement No.` | Rec | Payment information | plain text |
| `payments.project_name` | `payment.projectName` | `Project Name` | Rec | Payment information | plain text |
| `payments.balance_outstanding` | `payment.balanceOutstanding` | `Balance Outstanding (if any)` | Rec | Payment information | INR `₹` |

**Currency formatter (INR):** Indian digit grouping (`₹1,00,000`), ₹ symbol before amount, zero/absent values render as `₹0` only where the source shows them (invoice GST row shows ₹0; a blank discount/balance stays blank per §1.1).

---

## 12. Document workflow

```
UI FORM → DATABASE → VALIDATION → BUSINESS RULES → TEMPLATE → PDF → STORAGE → DOCUMENT VERSION
```

1. **UI form** — authorized users enter customer/project/pricing/payment data (Client Name, Address, Email, GSTIN, project details, fees, milestones, payments). Users never type into the PDF.
2. **Database** — single source of truth (tables per §11: companies, clients, projects, quotations, quotation_items, agreements, invoices, invoice_items, payments, documents).
3. **Validation** — required fields, formats, GSTIN shape, email/phone, INR amounts, document-number uniqueness.
4. **Business rules** — numbering per document type; milestone mapping (advance vs final); tax rules (GST only if registered); amount-in-words; balance-outstanding computation.
5. **Template** — versioned template selected per document type (only APPROVED templates in production, §13).
6. **PDF generation** — render template with internal bindings; output must match the current PDF structure (underline blanks preserved when data absent).
7. **Storage** — generated PDFs stored; approved documents are **immutable**.
8. **Document version** — every generated document is versioned and retained.

**Data flow between documents:** Quotation defines fees/payment terms → Agreement references quotation + SOW → Invoice references quotation + agreement + milestone → Receipt references invoice + agreement + project and computes balance outstanding.

---

## 13. Template versioning

Every PDF template is version-controlled. Template metadata:

| Field | Example |
|---|---|
| `template_id` | `AGREEMENT_PROFESSIONAL` |
| `template_type` | quotation / agreement / lawyer_review / invoice / receipt |
| `version` | `1.1` |
| `status` | Draft / Testing / Approved / Deprecated / Archived |
| `created_at` / `created_by` | timestamp / user |
| `approved_at` / `approved_by` | timestamp / user |
| `checksum/hash` | MD5/SHA of the approved PDF |

- Current files (hashes in §1) are the reference for template **v1.0** (Invoice/Receipt) and **v1.1** (Professional/Lawyer agreements, which were regenerated to underline-blank style). Example Pack is a reference artifact, not a production template.
- **Only APPROVED templates may be used for production document generation.**
- Approved templates must be protected from accidental replacement; promote new versions only through an explicit approval workflow (Draft → Testing → Approved → Deprecated/Archived).

---

## 14. PDF QA — two dimensions

Testing must cover **both** visual fidelity and text/extraction fidelity, reported separately.

### A. Visual fidelity
- Page dimensions (A4 595.3 × 841.9 pt) and page count per template
- Logo position/presence per page (§2.4.1)
- Header, footer, running heads
- Typography: font family, size, weight
- Colors (§2.2), margins, spacing
- Tables: columns, rows, borders, row spacing
- Signature blocks, underline-blank fields, alignment, page breaks
- Currency symbols (₹) render correctly; totals; section positioning

### B. Text / extraction fidelity
- Text selection, searchability, copy/paste
- Unicode extraction; ₹ extraction (Quirk A)
- HTML-tag leakage (`<b>`, Quirk B) — confirmed removed in generator output
- Document number, dates, amounts, client names, invoice/receipt numbers extract correctly

**Rule:** a PDF can pass visual fidelity while having imperfect text extraction (e.g., the source's own ₹ behavior). Report the two dimensions separately. Compare against the current source PDFs.

---

## 15. Implementation acceptance criteria (from the spec amendment)

- [ ] Current uploaded PDFs inspected (done — §1 hashes recorded)
- [ ] Current versions override previous versions
- [ ] Current page structures preserved
- [ ] Underline/blank fields preserved where applicable
- [ ] Internal `{{...}}` bindings not leaked into final PDFs
- [ ] Client data dynamically populates templates
- [ ] Project data dynamically populates templates
- [ ] Pricing dynamically populates financial documents
- [ ] Payment data dynamically populates receipts
- [ ] Document numbering dynamic
- [ ] Document versions preserved
- [ ] Approved documents immutable
- [ ] ₹ visual rendering verified
- [ ] ₹ text extraction tested
- [ ] `<b>` leakage tested
- [ ] Logo-per-page behavior verified
- [ ] Page count verified
- [ ] A4 dimensions verified
- [ ] Tables verified
- [ ] Signature blocks verified
- [ ] Headers/footers verified
- [ ] Visual comparison against source PDFs passes
- [ ] Text extraction comparison separately documented
