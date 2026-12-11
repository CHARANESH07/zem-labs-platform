"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, CheckCircle, FileText, AlertCircle, Loader2 } from "lucide-react";
import { PageHeader, ErrorBanner, Spinner } from "@/components/ui/feedback";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { formatPaise } from "@/lib/currency";

export default function WizardStep4({ projectId, clientId, documentType }: { projectId: string; clientId: string; documentType: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "generating" | "success" | "error">("idle");
  const [result, setResult] = useState<{ documentId: string; documentNumber: string; storagePath: string; checksum: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pollTimer, setPollTimer] = useState<NodeJS.Timeout | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    generate();
  }, []);

  async function generate() {
    setStatus("generating"); setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, clientId, documentType }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error?.message ?? "Generation failed");
      const jobId = body.data?.jobId ?? body.jobId;
      poll(jobId);
    } catch (e) { setStatus("error"); setError(e instanceof Error ? e.message : "Generation failed"); }
  }

  async function poll(jobId: string) {
    const res = await fetch(`/api/jobs/${jobId}`);
    const body = await res.json();
    if (!res.ok) { setStatus("error"); setError(body.error?.message ?? "Job failed"); return; }
    if (body.job.status === "SUCCEEDED") {
      const jobResult = typeof body.job.result === "string" ? JSON.parse(body.job.result) : body.job.result;
      setStatus("success");
      setResult({ documentId: jobResult?.documentId, documentNumber: jobResult?.documentNumber, storagePath: jobResult?.storagePath, checksum: jobResult?.checksum });
    } else if (body.job.status === "FAILED") {
      setStatus("error"); setError(body.job.error ?? "Generation failed");
    } else {
      setPollTimer(setTimeout(() => poll(jobId), 2000));
    }
  }

  useEffect(() => () => { if (pollTimer) clearTimeout(pollTimer); }, []);

  function download() { if (result?.storagePath) window.open(`/api/documents/${result.documentId}/download`, "_blank"); }

  return (
    <div>
      <PageHeader title="Step 4: Document Generation" subtitle="Rendering the PDF with exact fidelity to the current authoritative templates." actions={<Link href={`/wizard?step=review&projectId=${projectId}&clientId=${clientId}&type=${documentType}`} className="text-sm font-semibold text-[#0066FF] inline-flex items-center gap-1 hover:text-[#00A8FF]"><ArrowLeft className="w-3.5 h-3.5" /> Back</Link>} />
      {error && <ErrorBanner message={error} />}

      <Card className="max-w-2xl">
        <CardHeader title={status === "generating" ? "Generating…" : status === "success" ? "Document Ready" : "Generation Failed"} />
        <div className="px-6 pb-6 space-y-6">
          {status === "generating" && (
            <div className="flex flex-col items-center py-12"><Spinner className="w-10 h-10" /><p className="mt-4 text-sm text-gray-500">Rendering PDF with exact fidelity…</p></div>
          )}
          {status === "success" && result && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl p-4">
                <CheckCircle className="w-6 h-6 text-[#10B981]" />
                <div>
                  <p className="text-sm font-semibold text-[#1A1F3A]">Document generated successfully</p>
                  <p className="text-xs text-gray-500">{result.documentNumber}</p>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <dt className="text-gray-500">Document ID</dt><dd className="font-mono text-[#1A1F3A]">{result.documentId}</dd>
                <dt className="text-gray-500">Checksum</dt><dd className="font-mono text-[#1A1F3A]">{result.checksum?.slice(0,16)}…</dd>
                <dt className="text-gray-500">Storage Path</dt><dd className="font-mono text-gray-600 truncate">{result.storagePath}</dd>
              </dl>
              <div className="flex gap-3">
                <Button onClick={download}><Download className="w-4 h-4 mr-1" /> Download PDF</Button>
                <Button variant="secondary" onClick={() => router.push(`/documents/${result.documentId}`)}>View Details</Button>
              </div>
            </div>
          )}
          {status === "error" && (
            <div className="flex items-center gap-3 bg-red-50 border border-red-100 rounded-xl p-4">
              <AlertCircle className="w-6 h-6 text-[#EF4444]" />
              <div><p className="text-sm font-semibold text-[#1A1F3A]">Generation failed</p><p className="text-xs text-gray-500">{error}</p></div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}