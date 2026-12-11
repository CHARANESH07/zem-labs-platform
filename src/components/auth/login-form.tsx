"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ErrorBanner } from "@/components/ui/feedback";
import { LockKeyhole, Mail, ShieldCheck, Fingerprint, Sun, Moon } from "lucide-react";

const DEMO_CREDENTIALS: Array<{ label: string; email: string; password: string }> = [
  { label: "Super Admin", email: "superadmin@zemlabs", password: "Zemlabs@123" },
  { label: "Accounts", email: "accounts@zemlabs", password: "Zemlabs@123" },
  { label: "Project Manager", email: "pm@zemlabs", password: "Zemlabs@123" },
  { label: "Staff", email: "staff@zemlabs", password: "Zemlabs@123" },
];

type LoginResponse = {
  requiresMfa: boolean;
  user?: { id: string; email: string; name: string };
};

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      const body = (await res.json()) as LoginResponse & { error?: { message: string } };
      if (!res.ok) {
        setError(body.error?.message ?? "Unable to sign in");
        return;
      }
      if (body.requiresMfa) {
        router.push("/mfa");
        return;
      }
      router.push(next);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white overflow-hidden">
      {/* Brand panel */}
      <section className="lg:w-[38.2%] w-full bg-[#1A1F3A] relative flex flex-col items-center justify-center p-12 overflow-hidden border-r border-white/5">
        <div className="node-container">
          <div className="node w-2 h-2" style={{ top: "20%", left: "30%" }} />
          <div className="node w-3 h-3" style={{ top: "40%", left: "70%", animationDelay: "-5s" }} />
          <div className="node w-1.5 h-1.5" style={{ top: "70%", left: "20%", animationDelay: "-2s" }} />
          <div className="node w-4 h-4" style={{ top: "85%", left: "80%", animationDelay: "-12s" }} />
          <div className="node w-2 h-2" style={{ top: "15%", left: "85%", animationDelay: "-8s" }} />
          <div className="connector w-64 top-1/4 left-1/4 rotate-45" />
          <div className="connector w-48 top-1/2 left-1/3 -rotate-12" />
          <div className="connector w-80 bottom-1/4 right-1/4 rotate-[110deg]" />
        </div>

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="mb-8 w-24 h-24 bg-white rounded-2xl flex items-center justify-center shadow-2xl p-4">
            <span className="block w-full h-full bg-[#1A1F3A] rounded-xl flex items-center justify-center text-[#00A8FF] text-lg font-extrabold">
              ZL
            </span>
          </div>
          <h1 className="text-white text-3xl font-bold tracking-tight mb-2">ZEM Labs</h1>
          <p className="text-blue-300 text-sm font-medium uppercase tracking-[0.2em]">
            Building Intelligent Solutions
          </p>
          <div className="mt-16 max-w-xs text-blue-100/60 text-xs leading-relaxed">
            Internal Business Operating System
            <br />
            v4.2.0 • Secure Environment
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2 text-white/40 text-[10px] uppercase tracking-widest">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          <span>Enterprise Grade Security Active</span>
        </div>
      </section>

      {/* Form panel */}
      <main className="lg:w-[61.8%] w-full flex items-center justify-center p-6 sm:p-12 lg:p-24 bg-[#F9FAFB]">
        <div className="w-full max-w-md">
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-[#1A1F3A] text-2xl font-bold mb-2">Welcome Back</h2>
            <p className="text-gray-500 text-sm">
              Please enter your internal credentials to access the platform.
            </p>
          </div>

          <form className="space-y-6" onSubmit={submit}>
            <Field label="Email Address" required>
              <div className="relative">
                <Mail className="absolute inset-y-0 left-4 my-auto w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="name@zemlabs.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3.5 bg-white border border-gray-200 rounded-xl text-sm transition-all focus:ring-4 focus:ring-blue-500/5 placeholder:text-gray-400 text-[#1A1F3A] focus:outline-none focus:border-[#0066FF]"
                />
              </div>
            </Field>

            <Field label="Password" required>
              <div className="relative">
                <LockKeyhole className="absolute inset-y-0 left-4 my-auto w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3.5 bg-white border border-gray-200 rounded-xl text-sm transition-all focus:ring-4 focus:ring-blue-500/5 placeholder:text-gray-400 text-[#1A1F3A] focus:outline-none focus:border-[#0066FF]"
                />
              </div>
            </Field>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 text-[#0066FF] focus:ring-[#0066FF] border-gray-300 rounded cursor-pointer"
                />
                Remember me for 30 days
              </label>
            </div>

            {error && <ErrorBanner message={error} />}

            <Button type="submit" loading={busy} size="lg" className="w-full">
              Sign in to Dashboard
            </Button>
          </form>

          <div className="mt-12 pt-8 border-t border-gray-200">
            <div className="flex items-center gap-2 text-gray-400 mb-4">
              <span className="text-[10px] uppercase font-bold tracking-widest">
                Demo Role Identities
              </span>
            </div>
            <div className="grid grid-cols-2 gap-y-3 gap-x-4">
              {DEMO_CREDENTIALS.map((c) => (
                <button
                  key={c.email}
                  type="button"
                  className="text-left flex flex-col"
                  onClick={() => {
                    setEmail(c.email);
                    setPassword(c.password);
                  }}
                >
                  <span className="text-[11px] font-medium text-gray-400">{c.label}</span>
                  <code className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded w-fit">
                    {c.email}
                  </code>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 flex items-center justify-center gap-4 text-gray-400">
            <div className="flex items-center gap-1.5">
              <LockKeyhole className="w-3.5 h-3.5" />
              <span className="text-[10px] font-medium uppercase tracking-tighter">TLS 1.3 Encrypted</span>
            </div>
            <div className="h-1 w-1 bg-gray-300 rounded-full" />
            <div className="flex items-center gap-1.5">
              <Fingerprint className="w-3.5 h-3.5" />
              <span className="text-[10px] font-medium uppercase tracking-tighter">MFA Protected</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
