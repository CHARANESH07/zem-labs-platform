# ZEM Labs — Client Document Templates

This folder holds the **ZEM Labs client-facing document pack**: the master agreement, blank invoice, blank payment receipt, and a filled example of a complete client file (Quotation → Agreement → Invoice → Receipt).

These PDFs are the canonical, hand-authored reference versions. A reproduction pipeline must rebuild them from the reverse-engineering specification in **[`spec.md`](./spec.md)** — never by guessing layout or wording.

## Files

| File | Pages | What it is |
|------|-------|-----------|
| `ZEM_Labs_Example_Document_Pack.pdf` | 6 | Filled reference of a full fictional client file. **Never send to a real client.** |
| `ZEM_Labs_Client_Agreement_Professional_Blank.pdf` | 6 | Blank master agreement (33 clauses) for per-project filling. |
| `ZEM_Labs_Client_Agreement_Lawyer_Review_Version_FIXED.pdf` | 6 | Counsel/lawyer review draft of the master agreement (54 clauses + Schedule A SOW + Schedule B checklist). |
| `ZEM_Labs_Invoice_Blank.pdf` | 1 | Blank invoice. |
| `ZEM_Labs_Payment_Receipt_Blank.pdf` | 1 | Blank payment receipt. |
| `spec.md` | — | Reverse-engineering specification of all 5 PDFs (exact layout, labels, wording, typography, colors). |

## Working with these files

- **The PDFs are the source of truth.** `spec.md` is a capture; if a PDF is edited, update `spec.md` too.
- **Everything is fictional and template-based.** The blanks use underline fields; real client documents fill those fields (see the field mapping in `spec.md` §11).
- **Layout is precise** — A4, 45.4 pt content margins, navy `#0b1f3a` header bands, blue `#1565d8` accents, light-blue `#eef4ff` info boxes, body `#172033` on DejaVuSans, table numerals Helvetica 10 pt. Exact geometry is in `spec.md` §2–§7.

## Verification

After any regeneration, verify in **two QA dimensions** against `spec.md` §14 (visual fidelity + text/extraction fidelity):
- Visual: page count, running heads/footers, band/box positions and fills, logo per page (§2.4.1), ₹ rendering, tables, signature blocks.
- Text: extraction/searchability, no `<b>` leakage (Quirk B), no `{{...}}` binding leakage, document numbers/dates/amounts extract correctly.
- Field mapping (§11), document workflow (§12), and template versioning (§13) must be respected (only APPROVED templates; approved documents immutable).
- Known artifacts in `spec.md` §9 — follow the do-not-silently-fix policy (e.g., don't reintroduce `<b>` leakage or duplicate running-head text, but preserve source-present quirks like logo-per-page).

## Related

The ZEM Labs public website (incl. the project-enquiry endpoint) lives in the `zemlabs` repo.
