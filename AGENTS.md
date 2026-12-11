# AGENTS.md — Working in this folder

Guidance for AI agents and future contributors working on the ZEM Labs client document templates.

## Source of truth

- The **PDFs in this folder** are the canonical documents. `spec.md` is the reverse-engineering capture of them.
- **Never guess** layout, labels, or legal wording. Read `spec.md` (and, when in doubt, re-extract the PDF) before changing anything.
- If you edit a PDF, **update `spec.md`** so it stays an accurate capture. `spec.md` states the current file versions and notes that the files are living documents.

## Before you modify anything

1. Read `spec.md` first — it contains exact page geometry (pt), colors, fonts, and verbatim wording for all 5 templates.
2. For extraction, use the technique that produced `spec.md`:
   - Text: PyMuPDF `page.get_text("text")`.
   - Positioned spans (font/size/color): `page.get_text("dict")` → blocks → lines → spans (`bbox`, `font`, `size`, `color`).
   - Bands/boxes: `page.get_drawings()` → `rect`, `fill`, `color`, `width`.
   - Images: `page.get_images(full=True)` + `page.get_image_rects(xref)`.
3. Be aware extraction quirks (spec §9): the ₹ glyph may extract as ZapfDingbats `I`/`?`; `<b>` tags may leak into totals text; some pages lack the logo; em-dash vs hyphen varies by template. Follow the §9 **do-not-silently-fix policy**: verify the source, decide artifact vs source, fix only if visually safe, otherwise document and preserve.
4. When generating documents, obey the canonical field mapping in spec §11, the workflow in spec §12, and template versioning rules in spec §13 (production must only use APPROVED templates; approved documents immutable).

## Conventions

- A4 portrait, 45.4 pt content margins, navy `#0b1f3a` bands, blue `#1565d8` accents, light-blue `#eef4ff` info boxes, body `#172033` on DejaVuSans, table values Helvetica 10 pt.
- Preserve label wording exactly, including punctuation (e.g., `RECEIVED BY - ZEM LABS`, `PAYMENT INFORMATION / DETAIL`).
- Keep the ₹ symbol; verify it renders after any font/renderer change.

## Verification checklist (run after any regeneration)

Run **two QA dimensions separately** (spec §14) and report both:

### A. Visual fidelity
- [ ] Page count matches spec per template (Example 6, Professional 6, Lawyer 6, Invoice 1, Receipt 1).
- [ ] A4 dimensions (595.3 × 841.9 pt).
- [ ] Running heads and footers exact per template.
- [ ] Band/box positions, heights, and fills (navy vs light blue) match spec §2.6 and the page sections.
- [ ] Table columns, row spacing, and labels match.
- [ ] Logo position/presence per page matches spec §2.4.1.
- [ ] Signature blocks, underline-blank fields, alignment, page breaks.
- [ ] ₹ glyph renders correctly; totals and section positioning.

### B. Text / extraction fidelity
- [ ] Text selection, searchability, copy/paste works.
- [ ] Unicode extraction; ₹ extraction documented (Quirk A).
- [ ] No HTML-tag leakage (`<b>`) in totals (Quirk B).
- [ ] Document numbers, dates, amounts, client names, invoice/receipt numbers extract correctly.

### Cross-cutting
- [ ] Field mapping (spec §11) covers every filled value; no `{{...}}` bindings leak into output.
- [ ] Known artifacts not reintroduced (spec §9).
- [ ] Only APPROVED template versions used; approved documents immutable (spec §13).

## Data model

Use the field groups in spec §11 (`company`, `client`, `project`, `quotation`, `agreement`, `invoice`, `payment`). Templates render static labels verbatim; fill named fields only. The full DATABASE FIELD → INTERNAL VARIABLE → VISUAL FIELD → PAGE → SECTION → FORMATTER mapping is in spec §11; data flows through the UI FORM → DATABASE → VALIDATION → BUSINESS RULES → TEMPLATE → PDF → STORAGE → DOCUMENT VERSION workflow (spec §12).
