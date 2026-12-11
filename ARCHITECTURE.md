# ZEM Labs — Client Document Architecture

## 1. Overview

ZEM Labs produces a small, consistent set of client-facing PDFs. The architecture is deliberately simple: a **single shared visual system** applied across **five templates**, filled from a **single project data model**.

```
                    ┌─────────────────────────────┐
                    │  Project / Client data      │
                    │  (field set per spec §11)   │
                    └──────────────┬──────────────┘
                                   │
                                   v
        ┌──────────────────────────────────────────────────────┐
        │                  Renderer / pipeline                 │
        │  template model (HTML layout) ── fill ── print to A4 │
        └───────────────┬──────────────────────────────────────┘
                        │
        ┌───────────────┼───────────────┬───────────────────┐
        v               v               v                   v
   Quotation        Agreement      Invoice             Receipt
   (from quoted    (33 or 54      (blank / filled)     (blank / filled)
   items + terms)  clauses)
```

## 2. Components

### 2.1 The shared visual system (applies to all templates)
- **A4 portrait**, 595.3 × 841.9 pt.
- Content column x = 45.4 → 549.9 (width 504.5 pt); text margin x ≈ 51.4.
- **Palette:** navy `#0b1f3a` (bands/titles), blue `#1565d8` (accents/borders), light blue `#eef4ff` (info & totals boxes), slate `#667085` (labels), body `#172033`, hairline gray `#cbd5e1`/`#cdd6e2`, black table numerals.
- **Type:** DejaVuSans (body/labels), DejaVuSans-Bold (headings/titles), Helvetica 10 pt (table values). ₹ must render correctly.
- **Reusable primitives:**
  - Section label band — navy, 21 pt (labels) or 25.5 pt (table headers).
  - Info/reference box — light blue, variable height.
  - Totals box — light blue.
  - Signature block — band + two columns (FOR ZEM LABS / FOR CLIENT).
  - Table with hairline dividers.
  - Logo top-left + two-part footer.

Exact geometry and wording for every page are in `spec.md` §2–§7.

### 2.2 Template set
| Template | Source file | Role |
|----------|-------------|------|
| Example pack | `ZEM_Labs_Example_Document_Pack.pdf` | Filled reference, 6 pages |
| Professional agreement | `ZEM_Labs_Client_Agreement_Professional_Blank.pdf` | 33 clauses |
| Lawyer-review agreement | `ZEM_Labs_Client_Agreement_Lawyer_Review_Version_FIXED.pdf` | 54 clauses + Sched A/B |
| Invoice | `ZEM_Labs_Invoice_Blank.pdf` | Blank, 1 page |
| Receipt | `ZEM_Labs_Payment_Receipt_Blank.pdf` | Blank, 1 page |

### 2.3 Data model
Single project-centric model with groups: `company`, `client`, `project`, `quotation`, `agreement`, `invoice`, `payment`. Templates render static labels verbatim and substitute values at the named fields. The canonical DATABASE FIELD → INTERNAL TEMPLATE VARIABLE → VISUAL PDF FIELD → PAGE → SECTION → FORMATTER mapping is in spec §11.

### 2.4 Template versioning (spec §13)
- Every template carries `template_id`, `template_type`, `version`, `status` (Draft/Testing/Approved/Deprecated/Archived), `created_at/by`, `approved_at/by`, and a `checksum`.
- Current files are the reference for v1.0 (Invoice/Receipt) and v1.1 (Professional/Lawyer agreements); the Example Pack is a reference artifact.
- Production generation uses APPROVED templates only; approved documents are immutable.

## 3. Document generation flow (target pipeline)

The canonical end-to-end workflow (spec §12):

```
UI FORM → DATABASE → VALIDATION → BUSINESS RULES → TEMPLATE → PDF → STORAGE → DOCUMENT VERSION
```

1. **Capture project data** (client, project/SOW, fees, milestones) — from the enquiry/quoting step via UI forms; users never type into the PDF.
2. **Select templates** — quotation always; agreement (blank to fill or the master), invoice per milestone, receipt on payment. Only APPROVED template versions are used (spec §13).
3. **Fill fields** — map `company`/`client`/`project`/`quotation`/`agreement`/`invoice`/`payment` values using the canonical field mapping in spec §11.
4. **Render to PDF** — HTML templates → A4 PDF using a print-capable renderer (the current files are HTML printed to PDF; keep this so text stays selectable/extractable).
5. **QA gate** — dual-dimension verification (spec §14): visual fidelity (page count, running heads, bands, wording, ₹, logo placement) + text/extraction fidelity (extraction, no `<b>` leakage, no `{{...}}` binding leakage).
6. **Store & version** — generated PDFs stored; approved documents immutable and versioned (spec §13).

## 4. Data flow between documents

- **Quotation** defines the fee structure and payment terms that flow into the Agreement and Invoice.
- **Agreement** references the quotation and SOW (`Agreement No. | Quotation Ref | Project/SOW Ref`).
- **Invoice** references both quotation and agreement, plus the milestone being billed.
- **Receipt** references the invoice, agreement, and project, and shows balance outstanding.

Reference numbering: `ZEM-QTN-YYYY-XXXX`, `ZEM-AGR-YYYY-XXXX`, `ZEM-INV-YYYY-XXXX`, `ZEM-REC-YYYY-XXXX`.

## 5. Legal posture

- Templates state ZEM Labs is **not GST-registered** unless actually registered; tax fields are completed only as applicable.
- The professional agreement documents itself as a **starting point requiring Indian lawyer review** before high-value/IP-heavy/data-processing/international contracts.
- The lawyer-review draft leaves high-risk choices (liability cap, indemnity, arbitration seat, stamp duty, IP assignment, data processing) for counsel.

## 6. Known fidelity risks (see spec §9 for full list + policy)

The policy: **verify the source, distinguish artifact from source design, fix only when visually safe, otherwise document and preserve** (spec §9). Quirks: ₹ glyph fallback (extracts as ZapfDingbats `I` / `?`); em-dash/hyphen differences across templates; inconsistent logo presence per page in the current files; `<b>` tag leakage in example-pack totals (visual output correct — remove in generator output without changing visuals).
