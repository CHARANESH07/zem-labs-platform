"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Briefcase, FilePlus2, Check, ArrowRight, ArrowLeft, Search } from "lucide-react";
import { PageHeader } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { formatPaise } from "@/lib/currency";
import WizardStep4 from "./step4-generate";

const DOC_TYPES = [
  { key: "quotation", label: "Quotation", desc: "Priced proposal for a project scope" },
  { key: "agreement", label: "Client Agreement (Professional)", desc: "Standard professional engagement agreement" },
  { key: "lawyer", label: "Client Agreement (Lawyer Review)", desc: "Full lawyer-reviewed agreement with schedules" },
  { key: "sow", label: "Statement of Work", desc: "Detailed work scope, milestones and payment schedule" },
  { key: "invoice", label: "Invoice", desc: "Milestone invoice for payment collection" },
  { key: "receipt", label: "Payment Receipt", desc: "Receipt against a recorded payment" },
  { key: "pack", label: "Document Pack", desc: "Complete proposal, agreement, SOW, invoice and receipt bundle" },
];

export default function DocumentWizard({
  clients,
  projects,
  initial,
}: {
  clients: Array<{ id: string; legalName: string; email: string | null; status: string }>;
  projects: Array<{ id: string; name: string; clientId: string; status: string; services: Array<{ amountPaise: number }> }>;
  initial: Partial<{ step: string; projectId: string; clientId: string; type: string }>;
}) {
  const router = useRouter();
  // Only auto-advance to review/generate when a full selection is present.
  // A bare `?type=invoice` (e.g. from the invoices page CTA) must start at
  // client selection — otherwise generate() posts empty ids and returns 422.
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(() => {
    if (initial.type && initial.projectId && initial.clientId) return 5;
    if (initial.projectId && initial.clientId) return 4;
    if (initial.clientId) return 2;
    return 1;
  });
  const [clientId, setClientId] = useState(initial.clientId ?? "");
  const [projectId, setProjectId] = useState(initial.projectId ?? "");
  const [type, setType] = useState(initial.type ?? "");
  const [search, setSearch] = useState("");

  const filteredClients = clients.filter(
    (c) => !search || c.legalName.toLowerCase().includes(search.toLowerCase()) || (c.email ?? "").toLowerCase().includes(search.toLowerCase())
  );
  const clientProjects = projects.filter((p) => p.clientId === clientId);
  const selectedClient = clients.find((c) => c.id === clientId);
  const selectedProject = projects.find((p) => p.id === projectId);

  const steps = [
    { n: 1, label: "Client" },
    { n: 2, label: "Project" },
    { n: 3, label: "Document" },
    { n: 4, label: "Review" },
    { n: 5, label: "Generate" },
  ];

  return (
    <div>
      <PageHeader
        title="New Document"
        subtitle="Select the client, project and document type — the wizard assembles the PDF from your saved data with exact fidelity to the approved templates."
      />

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8 overflow-x-auto no-scrollbar">
        {steps.map((s, i) => {
          const isDone = s.n < step;
          const isActive = s.n === step;
          return (
            <div key={s.n} className="flex items-center gap-2 flex-shrink-0">
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold ${
                  isDone
                    ? "bg-emerald-50 text-[#10B981]"
                    : isActive
                    ? "bg-[#0066FF] text-white shadow-sm"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : <span>{s.n}</span>}
                {s.label}
              </div>
              {i < steps.length - 1 && <span className="text-gray-300 text-xs">•</span>}
            </div>
          );
        })}
      </div>

      {step === 1 && (
        <div>
          <div className="relative max-w-xl mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clients…"
              className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0066FF] focus:ring-4 focus:ring-blue-500/5"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredClients.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setClientId(c.id);
                  setProjectId("");
                  setStep(2);
                }}
                className="text-left bg-white border border-gray-200 rounded-2xl p-5 hover:border-[#0066FF] hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-[#1A1F3A]/5 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-[#0066FF]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#1A1F3A] truncate">{c.legalName}</p>
                    {c.email && <p className="text-xs text-gray-500 truncate">{c.email}</p>}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF]">
                  Select client <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            ))}
          </div>
          {filteredClients.length === 0 && (
            <p className="py-16 text-center text-sm text-gray-400">
              No clients match. <Link href="/clients/new" className="text-[#0066FF] font-semibold">Create one first</Link>.
            </p>
          )}
        </div>
      )}

      {step === 2 && (
        <div>
          <p className="text-sm text-gray-500 mb-4">
            Projects for <span className="font-semibold text-[#1A1F3A]">{selectedClient?.legalName}</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {clientProjects.map((p) => {
              const total = p.services.reduce((s, x) => s + x.amountPaise, 0);
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setProjectId(p.id);
                    setStep(3);
                  }}
                  className="text-left bg-white border border-gray-200 rounded-2xl p-5 hover:border-[#0066FF] hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-[#1A1F3A]/5 flex items-center justify-center">
                      <Briefcase className="w-5 h-5 text-[#0066FF]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1A1F3A] truncate">{p.name}</p>
                      <p className="text-xs text-gray-500">{formatPaise(total)}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge tone="navy">{p.status}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF]">
                      Select <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {clientProjects.length === 0 && (
            <p className="py-16 text-center text-sm text-gray-400">
              No projects for this client yet.{" "}
              <Link href={`/projects/new?clientId=${clientId}`} className="text-[#0066FF] font-semibold">
                Create one
              </Link>
            </p>
          )}
          <div className="mt-6">
            <button onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-sm font-semibold text-[#0066FF]">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to clients
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <p className="text-sm text-gray-500 mb-4">
            Generating a document for <span className="font-semibold text-[#1A1F3A]">{selectedProject?.name}</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {DOC_TYPES.map((d) => (
              <button
                key={d.key}
                onClick={() => {
                  setType(d.key);
                  setStep(4);
                }}
                className="text-left bg-white border border-gray-200 rounded-2xl p-5 hover:border-[#0066FF] hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0066FF] to-[#00A8FF] flex items-center justify-center text-white">
                    <FilePlus2 className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-[#1A1F3A]">{d.label}</p>
                </div>
                <p className="text-xs text-gray-500">{d.desc}</p>
              </button>
            ))}
          </div>
          <div className="mt-6">
            <button onClick={() => setStep(2)} className="inline-flex items-center gap-1 text-sm font-semibold text-[#0066FF]">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to projects
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="max-w-2xl">
          <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6">
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-4">Review selection</p>
            <dl className="divide-y divide-gray-100">
              <Row label="Client" value={selectedClient?.legalName ?? ""} />
              <Row label="Project" value={selectedProject?.name ?? ""} />
              <Row label="Document Type" value={DOC_TYPES.find((d) => d.key === type)?.label ?? ""} />
              <Row label="Data Source" value="Saved client, project and financial records" />
            </dl>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#0066FF]"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <button
              onClick={() => setStep(5)}
              className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-5 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
            >
              Generate Document <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => router.refresh()}
              className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500"
            >
              Reset wizard
            </button>
          </div>
        </div>
      )}

      {step === 5 && <WizardStep4 projectId={projectId} clientId={clientId} documentType={type} />}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-3">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="text-sm font-semibold text-[#1A1F3A]">{value}</dd>
    </div>
  );
}