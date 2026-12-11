"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DeleteButton({
  endpoint,
  label,
  confirmMessage,
  onDeleted,
}: {
  endpoint: string;
  label: string;
  confirmMessage?: string;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    if (!window.confirm(confirmMessage ?? `Delete this ${label}? This cannot be undone.`)) return;

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? `Unable to delete ${label}`);
      if (onDeleted) onDeleted();
      else router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to delete ${label}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
      <Button variant="ghost" size="sm" onClick={handleDelete} loading={busy} title={`Delete ${label}`} className="text-[#EF4444] hover:bg-red-50">
        <Trash2 className="w-4 h-4" />
      </Button>
      {error && <span className="text-xs text-[#EF4444]">{error}</span>}
    </span>
  );
}