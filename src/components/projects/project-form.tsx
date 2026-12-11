"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, TextArea, Select } from "@/components/ui/field";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ErrorBanner } from "@/components/ui/feedback";
import { Plus, Trash2, MoveUp, MoveDown } from "lucide-react";
import { rupeesToPaise } from "@/lib/currency";

export type ProjectFormValues = {
  clientId: string;
  name: string;
  status?: string;
  objective?: string | null;
  deliverables?: string | null;
  featuresIncluded?: string | null;
  featuresExcluded?: string | null;
  technology?: string | null;
  clientDependencies?: string | null;
  milestones?: string | null;
  acceptanceCriteria?: string | null;
  revisionAllowance?: string | null;
  supportPeriod?: string | null;
  ipOwnership?: string | null;
  thirdPartyCosts?: string | null;
  paymentSchedule?: string | null;
  cancellationTerms?: string | null;
  specialTerms?: string | null;
  sowRef?: string | null;
};

type ServiceRow = { description: string; quantity: number; ratePaise: number; serviceId?: string | null };

export function ProjectForm({
  clients,
  services,
  initial,
  initialServices = [],
  projectId,
  version,
  submitLabel = "Create Project",
}: {
  clients: Array<{ id: string; legalName: string }>;
  services: Array<{ id: string; name: string; unit: string | null; defaultRatePaise: number | null }>;
  initial?: ProjectFormValues;
  initialServices?: ServiceRow[];
  projectId?: string;
  version?: number;
  submitLabel?: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<ProjectFormValues>(
    initial ?? { clientId: clients[0]?.id ?? "", name: "", status: "DRAFT" }
  );
  const [rows, setRows] = useState<ServiceRow[]>(initialServices);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof ProjectFormValues>(k: K, v: ProjectFormValues[K]) {
    setValues((prev) => ({ ...prev, [k]: v }));
  }

  function addRow() {
    setRows((r) => [...r, { description: "", quantity: 1, ratePaise: 0, serviceId: null }]);
  }
  function updateRow(i: number, patch: Partial<ServiceRow>) {
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  }
  function removeRow(i: number) {
    setRows((r) => r.filter((_, idx) => idx !== i));
  }
  function moveRow(i: number, dir: -1 | 1) {
    setRows((r) => {
      const j = i + dir;
      if (j < 0 || j >= r.length) return r;
      const copy = [...r];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  function pickService(i: number, serviceId: string) {
    const svc = services.find((s) => s.id === serviceId);
    updateRow(i, {
      serviceId,
      description: svc?.name ?? "",
      ratePaise: svc?.defaultRatePaise ?? 0,
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const payload = {
      ...values,
      version,
      services: rows
        .filter((r) => r.description.trim())
        .map((r) => ({
          description: r.description,
          quantity: r.quantity,
          ratePaise: r.ratePaise,
          serviceId: r.serviceId,
        })),
    };
    try {
      const url = projectId ? `/api/projects/${projectId}` : "/api/projects";
      const res = await fetch(url, {
        method: projectId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error?.message ?? "Unable to save project");
        return;
      }
      router.push(`/projects/${body.project?.id ?? projectId}`);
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
            <Field label="Client" required>
              <Select value={values.clientId} onChange={(e) => set("clientId", e.target.value)} required>
                <option value="">Select a client…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.legalName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Project Name" required>
              <Input value={values.name ?? ""} onChange={(e) => set("name", e.target.value)} required placeholder="E-Commerce Platform Build" />
            </Field>
            <Field label="SOW Reference">
              <Input value={values.sowRef ?? ""} onChange={(e) => set("sowRef", e.target.value)} placeholder="SOW-2026-0001" />
            </Field>
            <Field label="Status">
              <Select value={values.status ?? "DRAFT"} onChange={(e) => set("status", e.target.value)}>
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
                <option value="ARCHIVED">Archived</option>
              </Select>
            </Field>
          </div>

          <Field label="Objective">
            <TextArea rows={2} value={values.objective ?? ""} onChange={(e) => set("objective", e.target.value)} placeholder="What the project aims to deliver" />
          </Field>
          <Field label="Deliverables">
            <TextArea rows={3} value={values.deliverables ?? ""} onChange={(e) => set("deliverables", e.target.value)} placeholder="Key deliverables (comma separated)" />
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Field label="Features Included">
              <TextArea rows={3} value={values.featuresIncluded ?? ""} onChange={(e) => set("featuresIncluded", e.target.value)} placeholder="In-scope features" />
            </Field>
            <Field label="Features Excluded">
              <TextArea rows={3} value={values.featuresExcluded ?? ""} onChange={(e) => set("featuresExcluded", e.target.value)} placeholder="Out-of-scope features" />
            </Field>
            <Field label="Technology">
              <Input value={values.technology ?? ""} onChange={(e) => set("technology", e.target.value)} placeholder="Next.js, PostgreSQL, …" />
            </Field>
            <Field label="Client Dependencies">
              <TextArea rows={1} value={values.clientDependencies ?? ""} onChange={(e) => set("clientDependencies", e.target.value)} placeholder="What the client must provide" />
            </Field>
          </div>

          <Field label="Milestones (JSON)">
            <TextArea
              rows={4}
              value={values.milestones ?? ""}
              onChange={(e) => set("milestones", e.target.value)}
              placeholder='[{"name":"Discovery & Design","due":"2026-03-31","amountPaise":150000,"status":"PENDING"}]'
            />
          </Field>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Field label="Acceptance Criteria">
              <TextArea rows={2} value={values.acceptanceCriteria ?? ""} onChange={(e) => set("acceptanceCriteria", e.target.value)} />
            </Field>
            <Field label="Revision Allowance">
              <Input value={values.revisionAllowance ?? ""} onChange={(e) => set("revisionAllowance", e.target.value)} />
            </Field>
            <Field label="Support Period">
              <Input value={values.supportPeriod ?? ""} onChange={(e) => set("supportPeriod", e.target.value)} />
            </Field>
            <Field label="IP Ownership">
              <TextArea rows={2} value={values.ipOwnership ?? ""} onChange={(e) => set("ipOwnership", e.target.value)} />
            </Field>
            <Field label="Third-Party Costs">
              <TextArea rows={2} value={values.thirdPartyCosts ?? ""} onChange={(e) => set("thirdPartyCosts", e.target.value)} />
            </Field>
            <Field label="Payment Schedule">
              <TextArea rows={2} value={values.paymentSchedule ?? ""} onChange={(e) => set("paymentSchedule", e.target.value)} />
            </Field>
            <Field label="Cancellation Terms">
              <TextArea rows={2} value={values.cancellationTerms ?? ""} onChange={(e) => set("cancellationTerms", e.target.value)} />
            </Field>
            <Field label="Special Terms">
              <TextArea rows={2} value={values.specialTerms ?? ""} onChange={(e) => set("specialTerms", e.target.value)} />
            </Field>
          </div>

          {/* Line items */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-[#1A1F3A]">Services / Line Items</h4>
              <Button type="button" variant="outline" size="sm" onClick={addRow}>
                <Plus className="w-3.5 h-3.5" /> Add line item
              </Button>
            </div>
            {rows.length === 0 && <p className="text-xs text-gray-400">No line items yet — services define the invoice/quotations values.</p>}
            <div className="space-y-3">
              {rows.map((row, i) => (
                <div key={i} className="grid grid-cols-12 gap-3 items-start bg-[#F8FAFC] border border-gray-100 rounded-xl p-3">
                  <div className="col-span-12 lg:col-span-3">
                    <Select value={row.serviceId ?? ""} onChange={(e) => pickService(i, e.target.value)} className="py-2">
                      <option value="">Free text service</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="col-span-12 lg:col-span-5">
                    <Input value={row.description} onChange={(e) => updateRow(i, { description: e.target.value })} placeholder="Description" className="py-2" />
                  </div>
                  <div className="col-span-4 lg:col-span-1">
                    <Input type="number" min={1} step={1} value={row.quantity} onChange={(e) => updateRow(i, { quantity: Number(e.target.value) })} className="py-2" />
                  </div>
                  <div className="col-span-6 lg:col-span-2">
                    <Input type="number" min={0} step={100} value={row.ratePaise / 100} onChange={(e) => updateRow(i, { ratePaise: rupeesToPaise(Number(e.target.value)) })} placeholder="Rate ₹" className="py-2" />
                  </div>
                  <div className="col-span-2 lg:col-span-1 flex items-center gap-1 justify-end">
                    <button type="button" onClick={() => moveRow(i, -1)} aria-label="Move up"><MoveUp className="w-4 h-4 text-gray-400 hover:text-[#0066FF]" /></button>
                    <button type="button" onClick={() => moveRow(i, 1)} aria-label="Move down"><MoveDown className="w-4 h-4 text-gray-400 hover:text-[#0066FF]" /></button>
                    <button type="button" onClick={() => removeRow(i)} aria-label="Remove"><Trash2 className="w-4 h-4 text-gray-400 hover:text-[#EF4444]" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>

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