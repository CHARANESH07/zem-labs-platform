"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, TextArea } from "@/components/ui/field";
import { Card, CardBody } from "@/components/ui/card";
import { ErrorBanner } from "@/components/ui/feedback";

export type ClientFormValues = {
  legalName: string;
  companyName?: string | null;
  address?: string | null;
  billingAddress?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  gstin?: string | null;
  authorizedRepresentative?: string | null;
  designation?: string | null;
  website?: string | null;
  notes?: string | null;
};

export function ClientForm({
  initial,
  clientId,
  version,
  submitLabel = "Create Client",
}: {
  initial?: ClientFormValues;
  clientId?: string;
  version?: number;
  submitLabel?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<ClientFormValues>(
    initial ?? {
      legalName: "",
      companyName: "",
      address: "",
      billingAddress: "",
      contactName: "",
      email: "",
      phone: "",
      gstin: "",
      authorizedRepresentative: "",
      designation: "",
      website: "",
      notes: "",
    }
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof ClientFormValues>(k: K, v: ClientFormValues[K]) {
    setValues((prev) => ({ ...prev, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const isEdit = Boolean(clientId);
      const url = isEdit ? `/api/clients/${clientId}` : "/api/clients";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, version }),
      });
      const body = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setError(body.error?.message ?? "Conflict: this record changed. Refresh and retry.");
        } else {
          setError(body.error?.message ?? "Unable to save client");
        }
        return;
      }
      router.push(`/clients/${body.client?.id ?? clientId}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <Card>
        <CardBody className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Field label="Legal Name" required>
              <Input value={values.legalName ?? ""} onChange={(e) => set("legalName", e.target.value)} required placeholder="Apex Systems Inc." />
            </Field>
            <Field label="Company Name">
              <Input value={values.companyName ?? ""} onChange={(e) => set("companyName", e.target.value)} placeholder="Trading / brand name" />
            </Field>
            <Field label="Address">
              <TextArea rows={3} value={values.address ?? ""} onChange={(e) => set("address", e.target.value)} placeholder="Registered office address" />
            </Field>
            <Field label="Billing Address">
              <TextArea rows={3} value={values.billingAddress ?? ""} onChange={(e) => set("billingAddress", e.target.value)} placeholder="Address used on invoices (leave blank to reuse address)" />
            </Field>
            <Field label="Contact Person">
              <Input value={values.contactName ?? ""} onChange={(e) => set("contactName", e.target.value)} placeholder="Rohan Mehta" />
            </Field>
            <Field label="Email">
              <Input type="email" value={values.email ?? ""} onChange={(e) => set("email", e.target.value)} placeholder="rohan@apexsystems.in" />
            </Field>
            <Field label="Phone">
              <Input value={values.phone ?? ""} onChange={(e) => set("phone", e.target.value)} placeholder="+91 98765 43210" />
            </Field>
            <Field label="GSTIN (if applicable)" hint="e.g. 29AAPCA1234F1Z5">
              <Input value={values.gstin ?? ""} onChange={(e) => set("gstin", e.target.value)} placeholder="29XXXXX0000X1Z5" />
            </Field>
            <Field label="Authorized Representative">
              <Input value={values.authorizedRepresentative ?? ""} onChange={(e) => set("authorizedRepresentative", e.target.value)} placeholder="Signatory on agreements" />
            </Field>
            <Field label="Designation">
              <Input value={values.designation ?? ""} onChange={(e) => set("designation", e.target.value)} placeholder="Director / Owner / Procurement Lead" />
            </Field>
            <Field label="Website">
              <Input value={values.website ?? ""} onChange={(e) => set("website", e.target.value)} placeholder="https://…" />
            </Field>
          </div>

          <Field label="Notes">
            <TextArea rows={3} value={values.notes ?? ""} onChange={(e) => set("notes", e.target.value)} placeholder="Internal notes — pricing context, relationship, etc." />
          </Field>

          {error && <ErrorBanner message={error} />}

          <div className="flex items-center gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {submitLabel}
            </Button>
          </div>
        </CardBody>
      </Card>
    </form>
  );
}
