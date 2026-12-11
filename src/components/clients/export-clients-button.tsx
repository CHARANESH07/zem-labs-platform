"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ChevronDown, Loader2, AlertTriangle } from "lucide-react";

type Props = {
  q: string;
  status: string;
};

// Dropdown with "Export All" / "Export Current Filter" options. Selection-based
// export is not offered because the Clients page renders cards (no checkboxes).
export default function ExportClientsButton({ q, status }: Props) {
  const [canExport, setCanExport] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"all" | "filtered" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((b) => setCanExport(Boolean(b.user?.permissions?.includes("clients.export"))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!canExport) return null;

  async function run(scope: "all" | "filtered") {
    if (busy) return;
    setBusy(scope);
    setError(null);
    setOpen(false);
    try {
      const params = new URLSearchParams({ scope });
      if (scope === "filtered") {
        if (q) params.set("q", q);
        if (status) params.set("status", status);
      }
      const res = await fetch(`/api/clients/export?${params}`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Export failed");
      }
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = /filename="?([^";]+)"?/.exec(disposition);
      const filename = match?.[1] ?? "ZEM_Labs_Client_Database.xlsx";
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={busy !== null}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1F3A] shadow-sm hover:bg-gray-50 disabled:opacity-60"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin text-[#0066FF]" /> : <Download className="w-4 h-4 text-[#0066FF]" />}
        Export Excel
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 rounded-xl border border-gray-100 bg-white shadow-lg z-20 overflow-hidden"
        >
          <button
            role="menuitem"
            disabled={busy !== null}
            onClick={() => run("all")}
            className="w-full px-4 py-3 text-left text-sm font-medium text-[#1A1F3A] hover:bg-gray-50 disabled:opacity-60"
          >
            Export all clients
          </button>
          <button
            role="menuitem"
            disabled={busy !== null}
            onClick={() => run("filtered")}
            className="w-full px-4 py-3 text-left text-sm font-medium text-[#1A1F3A] hover:bg-gray-50 disabled:opacity-60"
          >
            Export current filter results
          </button>
        </div>
      )}

      {error && (
        <div className="absolute right-0 mt-2 w-64 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 z-20">
          <AlertTriangle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-red-700">{error}</p>
        </div>
      )}
    </div>
  );
}
