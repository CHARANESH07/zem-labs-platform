"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ErrorBanner } from "@/components/ui/feedback";
import { logOut } from "@/app/actions/auth";

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {error && <ErrorBanner message={error} />}
      <Button
        variant="outline"
        size="sm"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await logOut();
            router.push("/login");
          } catch (e) {
            setError(e instanceof Error ? e.message : "Sign out failed");
          } finally {
            setBusy(false);
          }
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
