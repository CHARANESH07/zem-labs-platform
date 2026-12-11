"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/feedback";
import { ShieldCheck } from "lucide-react";

const OTPS = 6;

export function MfaForm() {
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(Array(OTPS).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  // If there is no pending challenge, send the user back to login.
  useEffect(() => {
    fetch("/api/auth/mfa", { method: "GET" })
      .then((r) => r.json())
      .then((b) => {
        if (!b.hasChallenge) router.replace("/login");
      })
      .catch(() => undefined);
  }, [router]);

  const focusIndex = useCallback((i: number) => {
    const el = inputs.current[i];
    el?.focus();
    el?.select();
  }, []);

  function onChange(i: number, value: string) {
    const v = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[i] = v;
      if (v && i < OTPS - 1) focusIndex(i + 1);
      return next;
    });
  }

  function onKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[i] && i > 0) focusIndex(i - 1);
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const token = digits.join("");
    if (token.length !== OTPS) {
      setError("Enter the complete 6-digit code");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error?.message ?? "Verification failed");
        setDigits(Array(OTPS).fill(""));
        focusIndex(0);
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#F9FAFB]">
      <div className="w-full max-w-[480px] bg-white rounded-[32px] login-card-shadow overflow-hidden border border-gray-100 flex flex-col items-center p-8 sm:p-12">
        <div className="mb-10 text-center">
          <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-lg p-3 mx-auto mb-6 border border-gray-50">
            <span className="block w-full h-full bg-[#1A1F3A] rounded-xl flex items-center justify-center text-[#00A8FF] text-xs font-extrabold">
              ZL
            </span>
          </div>
          <h1 className="text-[#1A1F3A] text-2xl font-bold tracking-tight mb-3">
            Two-Step Verification
          </h1>
          <p className="text-gray-500 text-sm leading-relaxed max-w-[280px] mx-auto">
            Enter the 6-digit code from your
            <br />
            authenticator app to continue.
          </p>
        </div>

        <form className="w-full space-y-8" onSubmit={submit}>
          <div className="flex justify-between gap-2 sm:gap-3">
            {Array.from({ length: OTPS }).map((_, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={1}
                value={digits[i]}
                autoFocus={i === 0}
                onChange={(e) => onChange(i, e.target.value)}
                onKeyDown={(e) => onKeyDown(i, e)}
                className="w-12 sm:w-14 h-16 sm:h-[4.5rem] text-center text-xl font-semibold rounded-xl border border-gray-200 text-[#1A1F3A] bg-white transition-all focus:outline-none focus:border-[#0066FF] focus:ring-4 focus:ring-blue-500/10"
              />
            ))}
          </div>

          {error && <ErrorBanner message={error} />}

          <Button type="submit" loading={busy} size="lg" className="w-full">
            Verify and Continue
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 w-full text-center">
          <p className="text-xs text-gray-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
            Protected by two-factor authentication
          </p>
          <button
            onClick={() => router.replace("/login")}
            className="mt-3 text-xs font-semibold text-[#0066FF] hover:text-[#00A8FF]"
          >
            Back to sign in
          </button>
        </div>
      </div>
    </div>
  );
}
