"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, TextArea } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";
import { rupeesToPaise } from "@/lib/currency";

export function ServiceForm({
  categories,
}: {
  categories: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    categoryId: "",
    description: "",
    unit: "milestone",
    defaultRatePaise: 0,
    rateInput: "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          categoryId: form.categoryId || null,
          description: form.description || null,
          unit: form.unit || null,
          defaultRatePaise: rupeesToPaise(Number(form.rateInput) || 0),
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Unable to create service");
      router.refresh();
      setForm({ name: "", categoryId: "", description: "", unit: "milestone", defaultRatePaise: 0, rateInput: "" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create service");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl zem-card-shadow border border-gray-100 p-5">
      <div className="space-y-4">
        <Field label="Service Name" required>
          <Input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
            placeholder="UI/UX Design"
          />
        </Field>
        <Field label="Category">
          <Select value={form.categoryId} onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}>
            <option value="">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Unit">
            <Select value={form.unit} onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}>
              <option value="milestone">Milestone</option>
              <option value="hour">Hour</option>
              <option value="screen">Screen</option>
              <option value="fixed">Fixed</option>
            </Select>
          </Field>
          <Field label="Default Rate (₹)">
            <Input
              type="number"
              min={0}
              step={100}
              value={form.rateInput}
              onChange={(e) => setForm((f) => ({ ...f, rateInput: e.target.value }))}
              placeholder="15000"
            />
          </Field>
        </div>
        <Field label="Description">
          <TextArea rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
        </Field>
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end">
          <Button type="submit" loading={busy} size="sm">
            Create Service
          </Button>
        </div>
      </div>
    </form>
  );
}