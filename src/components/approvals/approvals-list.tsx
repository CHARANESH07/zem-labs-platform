"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardBody } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { ErrorBanner } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { formatPaise } from "@/lib/currency";
import { Check, X, FileText, PenTool, CreditCard } from "lucide-react";

type QuotationRow = { id: string; number: string; status: string; totalPaise: number; client: { legalName: string } };
type AgreementRow = { id: string; number: string; status: string; client: { legalName: string } };
type InvoiceRow = { id: string; number: string; status: string; grandTotalPaise: number; client: { legalName: string } };

export function ApprovalsList({
  quotations,
  agreements,
  invoices,
}: {
  quotations: QuotationRow[];
  agreements: AgreementRow[];
  invoices: InvoiceRow[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(resourceType: "quotation" | "agreement" | "invoice", id: string, action: "approve" | "reject") {
    setBusy(`${resourceType}:${id}:${action}`);
    setError(null);
    try {
      const res = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceType, id, action }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Action failed");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  }

  const hasAny = quotations.length + agreements.length + invoices.length > 0;

  if (!hasAny) {
    return (
      <Card className="flex flex-col items-center justify-center py-20 text-gray-400">
        <Check className="w-10 h-10 mb-3 text-[#10B981]" />
        <p className="text-sm">All caught up — nothing awaits approval.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} />}

      {quotations.length > 0 && (
        <Card>
          <div className="px-6 pt-6 pb-4 border-b border-gray-100">
            <h3 className="text-base font-bold text-[#1A1F3A] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0066FF]" /> Quotations
            </h3>
          </div>
          <div className="divide-y divide-gray-100">
            {quotations.map((q) => (
              <Row
                key={q.id}
                title={q.number}
                subtitle={`${q.client.legalName} · ${formatPaise(q.totalPaise)}`}
                onApprove={() => act("quotation", q.id, "approve")}
                onReject={() => act("quotation", q.id, "reject")}
                busy={busy === `quotation:${q.id}:approve` || busy === `quotation:${q.id}:reject`}
              />
            ))}
          </div>
        </Card>
      )}

      {agreements.length > 0 && (
        <Card>
          <div className="px-6 pt-6 pb-4 border-b border-gray-100">
            <h3 className="text-base font-bold text-[#1A1F3A] flex items-center gap-2">
              <PenTool className="w-4 h-4 text-[#0066FF]" /> Agreements
            </h3>
          </div>
          <div className="divide-y divide-gray-100">
            {agreements.map((a) => (
              <Row
                key={a.id}
                title={a.number}
                subtitle={a.client.legalName}
                onApprove={() => act("agreement", a.id, "approve")}
                onReject={() => act("agreement", a.id, "reject")}
                busy={busy === `agreement:${a.id}:approve` || busy === `agreement:${a.id}:reject`}
              />
            ))}
          </div>
        </Card>
      )}

      {invoices.length > 0 && (
        <Card>
          <div className="px-6 pt-6 pb-4 border-b border-gray-100">
            <h3 className="text-base font-bold text-[#1A1F3A] flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#0066FF]" /> Invoices
            </h3>
          </div>
          <div className="divide-y divide-gray-100">
            {invoices.map((inv) => (
              <Row
                key={inv.id}
                title={inv.number}
                subtitle={`${inv.client.legalName} · ${formatPaise(inv.grandTotalPaise)}`}
                onApprove={() => act("invoice", inv.id, "approve")}
                onReject={() => act("invoice", inv.id, "reject")}
                busy={busy === `invoice:${inv.id}:approve` || busy === `invoice:${inv.id}:reject`}
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function Row({
  title,
  subtitle,
  onApprove,
  onReject,
  busy,
}: {
  title: string;
  subtitle: string;
  onApprove: () => void;
  onReject: () => void;
  busy: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-6 py-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#1A1F3A]">{title}</p>
        <p className="text-xs text-gray-500">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2">
        <StatusBadge status="PENDING_REVIEW" />
        <Button size="sm" variant="success" onClick={onApprove} disabled={busy}>
          <Check className="w-4 h-4" /> Approve
        </Button>
        <Button size="sm" variant="danger" onClick={onReject} disabled={busy}>
          <X className="w-4 h-4" /> Reject
        </Button>
      </div>
    </div>
  );
}