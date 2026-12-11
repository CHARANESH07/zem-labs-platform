import * as XLSX from "xlsx-js-style";
import { unzipSync, zipSync, strFromU8, strToU8 } from "fflate";
import { paiseToRupees } from "@/lib/currency";

// ---------------------------------------------------------------------------
// Client database export (spec §18 — Excel export).
// Money is stored as integer paise; sheets carry INR-rupee numbers formatted
// with Indian digit grouping (1,25,000). Header row is frozen and an
// autofilter is applied on every sheet.
// ---------------------------------------------------------------------------

export type ClientExportRecord = {
  id: string;
  legalName: string;
  companyName: string | null;
  address: string | null;
  billingAddress: string | null;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  authorizedRepresentative: string | null;
  designation: string | null;
  website: string | null;
  status: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  contacts: Array<{
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    designation: string | null;
    isPrimary: boolean;
    createdAt: Date | string;
  }>;
  projects: Array<{
    id: string;
    name: string;
    status: string;
    createdAt: Date | string;
    updatedAt: Date | string;
  }>;
  quotations: Array<{
    id: string;
    number: string;
    quotationDate: Date | string;
    subtotalPaise: number;
    taxPaise: number;
    totalPaise: number;
    status: string;
    createdAt: Date | string;
  }>;
  invoices: Array<{
    id: string;
    number: string;
    status: string;
    invoiceDate: Date | string;
    dueDate: Date | string | null;
    subtotalPaise: number;
    discountPaise: number;
    taxPaise: number;
    grandTotalPaise: number;
    createdAt: Date | string;
  }>;
  payments: Array<{
    id: string;
    amountPaise: number;
    method: string;
    utr: string | null;
    paymentDate: Date | string;
    status: string;
    createdAt: Date | string;
    invoice: { number: string } | null;
  }>;
  receipts: Array<{
    id: string;
    number: string;
    receiptDate: Date | string;
    createdAt: Date | string;
    payment: { amountPaise: number } | null;
  }>;
};

// Indian-digit-grouped INR number format. `\,` is a literal comma so grouping
// stays 1,25,000 regardless of the reader's locale.
const INR_NUMFMT =
  '[>=10000000]"₹"##\\,##\\,##\\,##0.00;[>=100000]"₹"##\\,##\\,##0.00;[>=1000]"₹"##\\,##0.00;"₹"0.00';

const HEADER_FILL = { fgColor: { rgb: "1A1F3A" } };

type ColSpec = {
  header: string;
  width: number;
  kind: "text" | "id" | "money" | "date" | "status";
  wrap?: boolean;
};

function buildSheet(name: string, cols: ColSpec[], rows: unknown[][]): XLSX.WorkSheet {
  const aoa: unknown[][] = [cols.map((c) => c.header), ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  ws["!cols"] = cols.map((c) => ({ wch: c.width }));
  ws["!autofilter"] = {
    ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: cols.length - 1 } }),
  };

  for (let c = 0; c < cols.length; c++) {
    const headerAddr = XLSX.utils.encode_cell({ r: 0, c });
    ws[headerAddr].s = {
      font: { bold: true, color: { rgb: "FFFFFF" }, sz: 11 },
      fill: HEADER_FILL,
      alignment: { vertical: "center" },
    };
  }

  for (let r = 1; r <= rows.length; r++) {
    for (let c = 0; c < cols.length; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      if (!cell) continue;
      const kind = cols[c].kind;
      if (kind === "money") {
        cell.z = INR_NUMFMT;
        cell.s = { ...(cell.s ?? {}), alignment: { horizontal: "right", vertical: "top" } };
      } else if (kind === "date") {
        cell.z = "dd/mm/yyyy";
        cell.s = { ...(cell.s ?? {}), alignment: { vertical: "top" } };
      } else if (kind === "id") {
        cell.z = "@";
      } else if (cols[c].wrap) {
        cell.s = { ...(cell.s ?? {}), alignment: { wrapText: true, vertical: "top" } };
      }
    }
  }

  ws["!rows"] = [{ hpt: 22 }];
  return ws;
}

function text(v: string | null | undefined): string {
  return v ?? "";
}

function excelSerial(d: Date | string): number {
  const date = typeof d === "string" ? new Date(d) : d;
  return Math.round(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000) + 25569;
}

function money(paise: number | null | undefined): number {
  return paiseToRupees(paise ?? 0);
}

function prettyStatus(v: string | null | undefined): string {
  if (!v) return "";
  return v
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function buildClientWorkbook(clients: ClientExportRecord[]): Buffer {
  const wb = XLSX.utils.book_new();

  const clientRows = clients.map((c) => [
    c.id,
    c.legalName,
    text(c.companyName),
    text(c.email),
    text(c.phone),
    text(c.gstin),
    text(c.address),
    text(c.billingAddress),
    text(c.contactName),
    text(c.authorizedRepresentative),
    text(c.designation),
    text(c.website),
    prettyStatus(c.status),
    excelSerial(c.createdAt),
    excelSerial(c.updatedAt),
  ]);
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      "Clients",
      [
        { header: "Client ID", width: 26, kind: "id" },
        { header: "Legal Name", width: 26, kind: "text" },
        { header: "Company Name", width: 26, kind: "text" },
        { header: "Email", width: 30, kind: "text" },
        { header: "Phone", width: 16, kind: "text" },
        { header: "GSTIN", width: 18, kind: "id" },
        { header: "Address", width: 34, kind: "text", wrap: true },
        { header: "Billing Address", width: 34, kind: "text", wrap: true },
        { header: "Contact Person", width: 22, kind: "text" },
        { header: "Authorized Rep", width: 22, kind: "text" },
        { header: "Designation", width: 18, kind: "text" },
        { header: "Website", width: 26, kind: "text" },
        { header: "Status", width: 14, kind: "status" },
        { header: "Created", width: 12, kind: "date" },
        { header: "Updated", width: 12, kind: "date" },
      ],
      clientRows
    ),
    "Clients"
  );

  const contactRows = clients.flatMap((c) =>
    c.contacts.map((k) => [
      k.id,
      c.id,
      c.legalName,
      k.name,
      text(k.designation),
      text(k.email),
      text(k.phone),
      k.isPrimary ? "Yes" : "No",
      excelSerial(k.createdAt),
    ])
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      "Contacts",
      [
        { header: "Contact ID", width: 26, kind: "id" },
        { header: "Client ID", width: 26, kind: "id" },
        { header: "Client Name", width: 26, kind: "text" },
        { header: "Contact Name", width: 24, kind: "text" },
        { header: "Designation", width: 18, kind: "text" },
        { header: "Email", width: 30, kind: "text" },
        { header: "Phone", width: 16, kind: "text" },
        { header: "Primary", width: 10, kind: "status" },
        { header: "Created", width: 12, kind: "date" },
      ],
      contactRows
    ),
    "Contacts"
  );

  const projectRows = clients.flatMap((c) =>
    c.projects.map((p) => [
      p.id,
      c.id,
      c.legalName,
      p.name,
      prettyStatus(p.status),
      excelSerial(p.createdAt),
      excelSerial(p.updatedAt),
    ])
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      "Projects",
      [
        { header: "Project ID", width: 26, kind: "id" },
        { header: "Client ID", width: 26, kind: "id" },
        { header: "Client Name", width: 26, kind: "text" },
        { header: "Project Name", width: 30, kind: "text" },
        { header: "Status", width: 16, kind: "status" },
        { header: "Created", width: 12, kind: "date" },
        { header: "Updated", width: 12, kind: "date" },
      ],
      projectRows
    ),
    "Projects"
  );

  const quotationRows = clients.flatMap((c) =>
    c.quotations.map((qt) => [
      qt.id,
      qt.number,
      c.id,
      c.legalName,
      prettyStatus(qt.status),
      excelSerial(qt.quotationDate),
      money(qt.subtotalPaise),
      money(qt.taxPaise),
      money(qt.totalPaise),
      excelSerial(qt.createdAt),
    ])
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      "Quotations",
      [
        { header: "Quotation ID", width: 26, kind: "id" },
        { header: "Number", width: 18, kind: "id" },
        { header: "Client ID", width: 26, kind: "id" },
        { header: "Client Name", width: 26, kind: "text" },
        { header: "Status", width: 16, kind: "status" },
        { header: "Quotation Date", width: 14, kind: "date" },
        { header: "Subtotal", width: 14, kind: "money" },
        { header: "Tax", width: 14, kind: "money" },
        { header: "Total", width: 14, kind: "money" },
        { header: "Created", width: 12, kind: "date" },
      ],
      quotationRows
    ),
    "Quotations"
  );

  const invoiceRows = clients.flatMap((c) =>
    c.invoices.map((inv) => [
      inv.id,
      inv.number,
      c.id,
      c.legalName,
      prettyStatus(inv.status),
      excelSerial(inv.invoiceDate),
      inv.dueDate ? excelSerial(inv.dueDate) : "",
      money(inv.subtotalPaise),
      money(inv.discountPaise),
      money(inv.taxPaise),
      money(inv.grandTotalPaise),
      excelSerial(inv.createdAt),
    ])
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      "Invoices",
      [
        { header: "Invoice ID", width: 26, kind: "id" },
        { header: "Number", width: 18, kind: "id" },
        { header: "Client ID", width: 26, kind: "id" },
        { header: "Client Name", width: 26, kind: "text" },
        { header: "Status", width: 16, kind: "status" },
        { header: "Invoice Date", width: 14, kind: "date" },
        { header: "Due Date", width: 12, kind: "date" },
        { header: "Subtotal", width: 14, kind: "money" },
        { header: "Discount", width: 14, kind: "money" },
        { header: "Tax", width: 14, kind: "money" },
        { header: "Grand Total", width: 14, kind: "money" },
        { header: "Created", width: 12, kind: "date" },
      ],
      invoiceRows
    ),
    "Invoices"
  );

  const paymentRows = clients.flatMap((c) =>
    c.payments.map((p) => [
      p.id,
      c.id,
      c.legalName,
      text(p.invoice?.number),
      money(p.amountPaise),
      excelSerial(p.paymentDate),
      p.method,
      text(p.utr),
      prettyStatus(p.status),
      excelSerial(p.createdAt),
    ])
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      "Payments",
      [
        { header: "Payment ID", width: 26, kind: "id" },
        { header: "Client ID", width: 26, kind: "id" },
        { header: "Client Name", width: 26, kind: "text" },
        { header: "Invoice Number", width: 18, kind: "id" },
        { header: "Amount", width: 14, kind: "money" },
        { header: "Payment Date", width: 14, kind: "date" },
        { header: "Method", width: 16, kind: "text" },
        { header: "UTR", width: 20, kind: "id" },
        { header: "Status", width: 12, kind: "status" },
        { header: "Created", width: 12, kind: "date" },
      ],
      paymentRows
    ),
    "Payments"
  );

  const receiptRows = clients.flatMap((c) =>
    c.receipts.map((r) => [
      r.id,
      r.number,
      c.id,
      c.legalName,
      money(r.payment?.amountPaise),
      excelSerial(r.receiptDate),
      excelSerial(r.createdAt),
    ])
  );
  XLSX.utils.book_append_sheet(
    wb,
    buildSheet(
      "Receipts",
      [
        { header: "Receipt ID", width: 26, kind: "id" },
        { header: "Number", width: 18, kind: "id" },
        { header: "Client ID", width: 26, kind: "id" },
        { header: "Client Name", width: 26, kind: "text" },
        { header: "Amount", width: 14, kind: "money" },
        { header: "Receipt Date", width: 14, kind: "date" },
        { header: "Created", width: 12, kind: "date" },
      ],
      receiptRows
    ),
    "Receipts"
  );

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx", cellStyles: true });
  const bytes = Buffer.isBuffer(buf) ? buf : Buffer.from(buf as Uint8Array);
  return freezeHeaderRow(bytes);
}

// xlsx-js-style (like SheetJS CE) does not write freeze panes, so inject
// <pane state="frozen"/> into every worksheet's sheetView after writing.
function freezeHeaderRow(buf: Buffer): Buffer {
  const files = unzipSync(new Uint8Array(buf));
  for (const name of Object.keys(files)) {
    if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) continue;
    let xml = strFromU8(files[name]);
    if (xml.includes("<pane ")) continue;
    xml = xml.replace(
      /(<sheetView\b[^>]*>)/,
      '$1<pane xSplit="0" ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'
    );
    files[name] = strToU8(xml);
  }
  return Buffer.from(zipSync(files, { level: 6 }));
}
