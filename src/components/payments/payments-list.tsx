"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";
import { DeleteButton } from "@/components/ui/delete-button";
import { formatPaise, rupeesToPaise } from "@/lib/currency";

export function PaymentsList({
  payments,
  canDelete = false,
}: {
  payments: Array<{
    id: string;
    amountPaise: number;
    amountInWords: string | null;
    method: string;
    utr: string | null;
    paymentDate: string | Date;
    client: { legalName: string };
    project: { name: string } | null;
    invoice: { number: string } | null;
  }>;
  canDelete?: boolean;
}) {
  if (payments.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center py-20 text-gray-400">
        <p className="text-sm">No payments recorded yet.</p>
      </Card>
    );
  }
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              {["Date", "Client", "Project / Invoice", "Method", "UTR", "Amount", ...(canDelete ? [""] : [])].map((h, i) => (
                <th key={i} className="text-left px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-5 py-4 whitespace-nowrap text-gray-600">
                  {new Date(p.paymentDate).toLocaleDateString()}
                </td>
                <td className="px-5 py-4 text-[#1A1F3A] font-semibold">{p.client.legalName}</td>
                <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                  {p.project?.name ?? p.invoice?.number ?? "—"}
                </td>
                <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{p.method.replace(/_/g, " ")}</td>
                <td className="px-5 py-4 text-gray-600 whitespace-nowrap">{p.utr ?? "—"}</td>
                <td className="px-5 py-4 text-[#1A1F3A] font-bold whitespace-nowrap">{formatPaise(p.amountPaise)}</td>
                {canDelete && (
                  <td className="px-5 py-4">
                    <DeleteButton
                      endpoint={`/api/payments/${p.id}`}
                      label="payment"
                      confirmMessage={`Cancel this payment of ${formatPaise(p.amountPaise)}? It will be excluded from records.`}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function PaymentForm({
  clients,
  projects,
  invoices,
}: {
  clients: Array<{ id: string; legalName: string }>;
  projects: Array<{ id: string; name: string; clientId: string }>;
  invoices: Array<{ id: string; number: string; clientId: string }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    clientId: clients[0]?.id ?? "",
    projectId: "",
    invoiceId: "",
    amount: "",
    method: "BANK_TRANSFER",
    utr: "",
    paymentDate: new Date().toISOString().slice(0, 10),
  });

  const scopedInvoices = invoices.filter((i) => i.clientId === form.clientId);
  const scopedProjects = projects.filter((p) => p.clientId === form.clientId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: form.clientId,
          projectId: form.projectId || null,
          invoiceId: form.invoiceId || null,
          amountPaise: rupeesToPaise(Number(form.amount)),
          method: form.method,
          utr: form.utr || null,
          paymentDate: form.paymentDate || null,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Unable to record payment");
      router.refresh();
      setForm({ ...form, amount: "", utr: "" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to record payment");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl zem-card-shadow border border-gray-100 p-5">
      <CardHeader title="Record Payment" subtitle="Creates the payment and its receipt number" />
      <CardBody className="space-y-4">
        <Field label="Client" required>
          <Select
            value={form.clientId}
            onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value, projectId: "", invoiceId: "" }))}
            required
          >
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.legalName}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Project">
            <Select value={form.projectId} onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}>
              <option value="">—</option>
              {scopedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Invoice">
            <Select value={form.invoiceId} onChange={(e) => setForm((f) => ({ ...f, invoiceId: e.target.value }))}>
              <option value="">—</option>
              {scopedInvoices.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.number}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount (₹)" required>
            <Input
              type="number"
              min={0}
              step={100}
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              required
              placeholder="150000"
            />
          </Field>
          <Field label="Method" required>
            <Select value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="CHEQUE">Cheque</option>
              <option value="CASH">Cash</option>
              <option value="OTHER">Other</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="UTR / Reference">
            <Input value={form.utr} onChange={(e) => setForm((f) => ({ ...f, utr: e.target.value }))} />
          </Field>
          <Field label="Payment Date">
            <Input
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm((f) => ({ ...f, paymentDate: e.target.value }))}
            />
          </Field>
        </div>
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end">
          <Button type="submit" loading={busy} size="sm">
            Record Payment
          </Button>
        </div>
      </CardBody>
    </form>
  );
}