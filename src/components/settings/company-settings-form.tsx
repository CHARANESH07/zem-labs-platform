"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, TextArea } from "@/components/ui/field";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ErrorBanner } from "@/components/ui/feedback";

export type CompanySettingsValues = {
  name: string;
  legalName?: string | null;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  gstin?: string | null;
  tagline?: string | null;
  website?: string | null;
  logoPath?: string | null;
  bankAccountName?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
  bankUpi?: string | null;
  authorizedSignatory?: string | null;
  authorizedDesignation?: string | null;
  signatureDate?: string | null;
};

export function CompanySettingsForm({ initial }: { initial?: CompanySettingsValues }) {
  const router = useRouter();
  const [values, setValues] = useState<CompanySettingsValues>(
    initial ?? {
      name: "",
      legalName: "",
      address: "",
      email: "",
      phone: "",
      gstin: "",
      tagline: "",
      website: "",
      logoPath: "",
      bankAccountName: "",
      bankName: "",
      bankAccountNumber: "",
      bankIfsc: "",
      bankUpi: "",
      authorizedSignatory: "",
      authorizedDesignation: "",
      signatureDate: "",
    }
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function set<K extends keyof CompanySettingsValues>(k: K, v: CompanySettingsValues[K]) {
    setValues((prev) => ({ ...prev, [k]: v }));
    setSaved(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error?.message ?? "Unable to save settings");
        return;
      }
      setSaved(true);
      setValues(body.company);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="space-y-6">
        <Card>
          <CardHeader
            title="Company Profile"
            subtitle="This information prints on quotations, agreements, invoices, receipts and the document pack."
          />
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field label="Company Name" required>
                <Input value={values.name} onChange={(e) => set("name", e.target.value)} required placeholder="ZEM Labs" />
              </Field>
              <Field label="Legal / Registered Name">
                <Input value={values.legalName ?? ""} onChange={(e) => set("legalName", e.target.value)} placeholder="ZEM Labs" />
              </Field>
              <Field label="Registered Address" hint="Printed in FROM / party blocks on all documents">
                <TextArea rows={3} value={values.address ?? ""} onChange={(e) => set("address", e.target.value)} placeholder="Registered office address" />
              </Field>
              <div className="space-y-6">
                <Field label="Email">
                  <Input type="email" value={values.email ?? ""} onChange={(e) => set("email", e.target.value)} placeholder="connect@zemlabs.in" />
                </Field>
                <Field label="Phone">
                  <Input value={values.phone ?? ""} onChange={(e) => set("phone", e.target.value)} placeholder="+91 90000 11111" />
                </Field>
              </div>
              <Field label="GSTIN" hint="GST is charged on documents only when this is a valid GST registration (e.g. 29XXXXX0000X1Z5). Use 'Not applicable / not registered' otherwise.">
                <Input value={values.gstin ?? ""} onChange={(e) => set("gstin", e.target.value)} placeholder="Not applicable / not registered" />
              </Field>
              <Field label="Website">
                <Input value={values.website ?? ""} onChange={(e) => set("website", e.target.value)} placeholder="www.zemlabs.in" />
              </Field>
              <Field label="Tagline / Footer line">
                <Input value={values.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} placeholder="Building Intelligent Solutions" />
              </Field>
              <Field label="Logo File Path" hint="Relative path to the logo used on PDFs">
                <Input value={values.logoPath ?? ""} onChange={(e) => set("logoPath", e.target.value)} placeholder="public/zemlabs-logo.jpeg" />
              </Field>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Bank Details"
            subtitle="Printed in the PAYMENT DETAILS section of invoices. Verify before sending any real invoice."
          />
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field label="Account Name">
                <Input value={values.bankAccountName ?? ""} onChange={(e) => set("bankAccountName", e.target.value)} placeholder="ZEM Labs" />
              </Field>
              <Field label="Bank Name">
                <Input value={values.bankName ?? ""} onChange={(e) => set("bankName", e.target.value)} placeholder="HDFC Bank" />
              </Field>
              <Field label="A/C No.">
                <Input value={values.bankAccountNumber ?? ""} onChange={(e) => set("bankAccountNumber", e.target.value)} placeholder="000000000000" />
              </Field>
              <Field label="IFSC">
                <Input value={values.bankIfsc ?? ""} onChange={(e) => set("bankIfsc", e.target.value)} placeholder="HDFC0000123" />
              </Field>
              <Field label="UPI ID">
                <Input value={values.bankUpi ?? ""} onChange={(e) => set("bankUpi", e.target.value)} placeholder="zemlabs@hdfcbank" />
              </Field>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Authorized Signatory" subtitle="Printed in signature blocks on agreements, invoices and receipts." />
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Field label="Signatory Name">
                <Input value={values.authorizedSignatory ?? ""} onChange={(e) => set("authorizedSignatory", e.target.value)} placeholder="Jane Doe" />
              </Field>
              <Field label="Designation">
                <Input value={values.authorizedDesignation ?? ""} onChange={(e) => set("authorizedDesignation", e.target.value)} placeholder="Director" />
              </Field>
              <Field label="Signature Date">
                <Input value={values.signatureDate ?? ""} onChange={(e) => set("signatureDate", e.target.value)} placeholder="13 Aug 2026" />
              </Field>
            </div>
          </CardBody>
        </Card>

        {error && <ErrorBanner message={error} />}

        <div className="flex items-center gap-3 justify-end">
          {saved && <span className="text-sm font-medium text-[#10B981]">Saved</span>}
          <Button type="submit" loading={busy}>
            Save Settings
          </Button>
        </div>
      </div>
    </form>
  );
}