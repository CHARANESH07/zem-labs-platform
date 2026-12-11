import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx-js-style";
import { unzipSync, strFromU8 } from "fflate";
import { buildClientWorkbook, type ClientExportRecord } from "@/server/excel/export";

function sampleClients(): ClientExportRecord[] {
  return [
    {
      id: "client_1",
      legalName: "Acme Engineering",
      companyName: "Acme Engg Pvt Ltd",
      address: "12 MG Road",
      billingAddress: "12 MG Road",
      contactName: "Ravi",
      email: "ravi@acme.in",
      phone: "09876543210",
      gstin: "27AABCU9603R1ZM",
      authorizedRepresentative: "Ravi Kumar",
      designation: "Director",
      website: "acme.example",
      status: "ACTIVE",
      createdAt: new Date(Date.UTC(2026, 0, 5, 10, 30)),
      updatedAt: new Date(Date.UTC(2026, 1, 10, 8, 0)),
      contacts: [
        {
          id: "contact_1",
          name: "Sita",
          email: "sita@acme.in",
          phone: "9876501234",
          designation: "Finance",
          isPrimary: true,
          createdAt: new Date(Date.UTC(2026, 0, 6)),
        },
      ],
      projects: [
        {
          id: "project_1",
          name: "CRM Build",
          status: "ACTIVE",
          createdAt: new Date(Date.UTC(2026, 0, 7)),
          updatedAt: new Date(Date.UTC(2026, 0, 9)),
        },
      ],
      quotations: [
        {
          id: "quotation_1",
          number: "ZEM-QTN-0001",
          quotationDate: new Date(Date.UTC(2026, 0, 8)),
          subtotalPaise: 125000,
          taxPaise: 45000,
          totalPaise: 170000,
          status: "APPROVED",
          createdAt: new Date(Date.UTC(2026, 0, 8)),
        },
      ],
      invoices: [
        {
          id: "invoice_1",
          number: "ZEM-INV-0001",
          status: "PAID",
          invoiceDate: new Date(Date.UTC(2026, 0, 15)),
          dueDate: new Date(Date.UTC(2026, 1, 15)),
          subtotalPaise: 125000,
          discountPaise: 5000,
          taxPaise: 45000,
          grandTotalPaise: 165000,
          createdAt: new Date(Date.UTC(2026, 0, 15)),
        },
      ],
      payments: [
        {
          id: "payment_1",
          amountPaise: 165000,
          method: "BANK_TRANSFER",
          utr: "UTR123456",
          paymentDate: new Date(Date.UTC(2026, 1, 1)),
          status: "ACTIVE",
          createdAt: new Date(Date.UTC(2026, 1, 1)),
          invoice: { number: "ZEM-INV-0001" },
        },
      ],
      receipts: [
        {
          id: "receipt_1",
          number: "ZEM-REC-0001",
          receiptDate: new Date(Date.UTC(2026, 1, 2)),
          createdAt: new Date(Date.UTC(2026, 1, 2)),
          payment: { amountPaise: 165000 },
        },
      ],
    },
  ];
}

function readWorkbook(): XLSX.WorkBook {
  const buf = buildClientWorkbook(sampleClients());
  return XLSX.read(buf, { type: "buffer" });
}

describe("buildClientWorkbook", () => {
  it("produces a valid xlsx with all 7 sheets", () => {
    const wb = readWorkbook();
    expect(wb.SheetNames).toEqual([
      "Clients",
      "Contacts",
      "Projects",
      "Quotations",
      "Invoices",
      "Payments",
      "Receipts",
    ]);
  });

  it("puts clients on the Clients sheet with headers in row 1", () => {
    const wb = readWorkbook();
    const ws = wb.Sheets["Clients"];
    expect(ws.A1.v).toBe("Client ID");
    expect(ws.B1.v).toBe("Legal Name");
    expect(ws.F1.v).toBe("GSTIN");
    expect(ws.B2.v).toBe("Acme Engineering");
  });

  it("keeps GSTIN, phone and IDs as text (no numeric coercion)", () => {
    const wb = readWorkbook();
    const ws = wb.Sheets["Clients"];
    expect(ws.A2.t).toBe("s");
    expect(ws.F2.t).toBe("s");
    expect(ws.F2.v).toBe("27AABCU9603R1ZM");
    expect(ws.E2.t).toBe("s");
    expect(ws.E2.v).toBe("09876543210");
  });

  it("converts paise to INR rupees on money cells", () => {
    const wb = readWorkbook();
    const qt = wb.Sheets["Quotations"];
    expect(qt.G2.v).toBe(1250); // subtotal 125000 paise = ₹1,250
    expect(qt.I2.v).toBe(1700); // total 170000 paise = ₹1,700

    const inv = wb.Sheets["Invoices"];
    expect(inv.K2.v).toBe(1650); // grand total

    const pay = wb.Sheets["Payments"];
    expect(pay.E2.v).toBe(1650);

    const rec = wb.Sheets["Receipts"];
    expect(rec.E2.v).toBe(1650);
  });

  it("writes dates as serial numbers", () => {
    const wb = readWorkbook();
    const ws = wb.Sheets["Clients"];
    expect(ws.N2.t).toBe("n");
    // 2026-01-05 -> serial 46027 (Excel epoch offset)
    expect(ws.N2.v).toBe(46027);
  });

  it("freezes the header row (pane injected into sheet XML)", () => {
    const buf = buildClientWorkbook(sampleClients());
    const files = unzipSync(new Uint8Array(buf));
    const sheetNames = Object.keys(files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
    expect(sheetNames.length).toBe(7);
    for (const name of sheetNames) {
      const xml = strFromU8(files[name]);
      expect(xml).toContain('<pane xSplit="0" ySplit="1" topLeftCell="A2"');
      expect(xml).toContain('state="frozen"');
    }
  });

  it("adds an autofilter to every sheet", () => {
    const buf = buildClientWorkbook(sampleClients());
    const files = unzipSync(new Uint8Array(buf));
    const sheetNames = Object.keys(files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
    for (const name of sheetNames) {
      const xml = strFromU8(files[name]);
      expect(xml).toContain("<autoFilter");
    }
  });

  it("handles an empty relation set without failing", () => {
    const client: ClientExportRecord = {
      ...sampleClients()[0],
      contacts: [],
      projects: [],
      quotations: [],
      invoices: [],
      payments: [],
      receipts: [],
    };
    const buf = buildClientWorkbook([client]);
    const wb = XLSX.read(buf, { type: "buffer" });
    expect(wb.SheetNames.length).toBe(7);
    expect(wb.Sheets["Contacts"]).toBeDefined();
    expect(wb.Sheets["Receipts"]).toBeDefined();
  });
});
