"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Plus, Users, Building2, Mail, Phone, ArrowRight } from "lucide-react";
import { PageHeader, ErrorBanner, LoadingRow } from "@/components/ui/feedback";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/ui/delete-button";
import ExportClientsButton from "@/components/clients/export-clients-button";

type ClientRow = {
  id: string;
  legalName: string;
  companyName: string | null;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  status: string;
  createdAt: string;
  _count: { projects: number };
};

export default function ClientsPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [data, setData] = useState<ClientRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [canDelete, setCanDelete] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((b) => setCanDelete(Boolean(b.user?.permissions?.includes("clients.delete"))))
      .catch(() => {});
  }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      const res = await fetch(`/api/clients?${params}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Failed to load clients");
      setData(body.clients);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load clients");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status]);

  return (
    <div>
      <PageHeader
        title="Clients"
        subtitle="Manage your client portfolio and reuse the same data across quotations, agreements, invoices and receipts."
        actions={
          <div className="flex items-center gap-3">
            <ExportClientsButton q={q} status={status} />
            <Link
              href="/clients/new"
              className="inline-flex items-center gap-2 rounded-xl text-white bg-gradient-to-r from-[#0066FF] to-[#00A8FF] px-4 py-2.5 text-sm font-semibold shadow-sm hover:brightness-110"
            >
              <Plus className="w-4 h-4" /> New Client
            </Link>
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email or phone…"
            className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0066FF] focus:ring-4 focus:ring-blue-500/5"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#0066FF]"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {loading && <LoadingRow rows={5} />}

      {!loading && data !== null && data.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Users className="w-10 h-10 mb-3" />
          <p className="text-sm">No clients found.</p>
          {!q && !status && (
            <Link href="/clients/new" className="mt-3 text-sm font-semibold text-[#0066FF]">
              Create your first client
            </Link>
          )}
        </Card>
      )}

      {!loading && data !== null && data.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {data.map((c) => (
            <Link key={c.id} href={`/clients/${c.id}`}>
              <Card className="p-5 hover:shadow-md transition-shadow h-full">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#1A1F3A]/5 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-[#0066FF]" />
                  </div>
                  <div className="flex items-center gap-2">
                    {canDelete && c.status !== "ARCHIVED" && (
                      <DeleteButton
                        endpoint={`/api/clients/${c.id}`}
                        label="client"
                        confirmMessage={`Archive client "${c.legalName}"? Their history is kept for records.`}
                        onDeleted={load}
                      />
                    )}
                    <StatusBadge status={c.status} />
                  </div>
                </div>
                <h3 className="text-sm font-bold text-[#1A1F3A] mb-1">{c.legalName}</h3>
                {c.companyName && c.companyName !== c.legalName && (
                  <p className="text-xs text-gray-500 mb-2">{c.companyName}</p>
                )}
                <div className="space-y-1.5 mt-3">
                  {c.email && (
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                      <Mail className="w-3.5 h-3.5 text-gray-400" /> {c.email}
                    </p>
                  )}
                  {c.phone && (
                    <p className="flex items-center gap-2 text-xs text-gray-500">
                      <Phone className="w-3.5 h-3.5 text-gray-400" /> {c.phone}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                  <span className="text-xs text-gray-400">
                    {c._count.projects} project{c._count.projects === 1 ? "" : "s"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF]">
                    View profile <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
