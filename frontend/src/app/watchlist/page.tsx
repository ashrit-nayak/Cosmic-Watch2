"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { getWatchlist, removeFromWatchlist, type WatchlistItem } from "@/lib/api";
import HazardBadge from "@/components/HazardBadge";

export default function WatchlistPage() {
  const pathname = usePathname();
  const [list, setList] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [auth, setAuth] = useState(false);

  function fetchWatchlist() {
    setLoading(true);
    getWatchlist()
      .then((res) => {
        setList(res.watchlist ?? []);
        setAuth(true);
      })
      .catch(() => setAuth(false))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (pathname !== "/watchlist") return;
    fetchWatchlist();
  }, [pathname]);

  useEffect(() => {
    const handler = () => pathname === "/watchlist" && fetchWatchlist();
    window.addEventListener("watchlist-updated", handler);
    return () => window.removeEventListener("watchlist-updated", handler);
  }, [pathname]);

  async function remove(designation: string) {
    await removeFromWatchlist(designation);
    setList((prev) => prev.filter((e) => e.designation !== designation));
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <span className="text-[var(--muted)]">Loading watchlist…</span>
      </div>
    );
  }

  if (!auth) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <h1 className="text-xl font-semibold">Watchlist</h1>
        <p className="mt-2 text-[var(--muted)]">
          Sign in with Google to save asteroids to your watchlist.
        </p>
        <a
          href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/auth/login/google`}
          className="mt-4 inline-block rounded-lg bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-dim)]"
        >
          Sign in with Google
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Your Watchlist</h1>
        <button
          onClick={() => fetchWatchlist()}
          disabled={loading}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm hover:bg-[var(--border)] disabled:opacity-50"
        >
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      {list.length === 0 ? (
        <p className="text-[var(--muted)]">No asteroids on your watchlist yet. Search and add one.</p>
      ) : (
        <ul className="space-y-4">
          {list.map((item) => (
            <li
              key={item.designation}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/asteroid/${encodeURIComponent(item.designation)}`}
                    className="font-medium text-[var(--accent)] hover:underline"
                  >
                    {item.asteroidData?.fullName ?? item.name} ({item.designation})
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {item.asteroidData && (
                      <HazardBadge
                        pha={item.asteroidData.pha ?? false}
                        riskLevel={undefined}
                        riskIndex={undefined}
                      />
                    )}
                    {item.asteroidData?.orbitClass && (
                      <span className="rounded bg-[var(--border)] px-2 py-0.5 text-xs text-[var(--muted)]">
                        {item.asteroidData.orbitClass.name}
                      </span>
                    )}
                    {item.asteroidData?.orbit?.periodDays != null && (
                      <span className="text-xs text-[var(--muted)]">
                        Period: {item.asteroidData.orbit.periodDays} d
                      </span>
                    )}
                    {item.asteroidData?.caData?.[0] && (
                      <span className="text-xs text-[var(--muted)]">
                        Next approach: {item.asteroidData.caData[0].date}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Added {new Date(item.addedAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => remove(item.designation)}
                  className="rounded border border-[var(--border)] px-3 py-1.5 text-sm text-[var(--muted)] hover:bg-[var(--border)] hover:text-[var(--hazard)]"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
