"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    if (token) {
      try {
        localStorage.setItem("cosmic_token", token);
      } catch {
        // ignore
      }
    }
    router.replace("/watchlist");
  }, [router, searchParams]);

  return (
    <div className="flex min-h-[200px] items-center justify-center">
      <span className="text-[var(--muted)]">Signing you in…</span>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[200px] items-center justify-center text-[var(--muted)]">Loading…</div>}>
      <CallbackContent />
    </Suspense>
  );
}
