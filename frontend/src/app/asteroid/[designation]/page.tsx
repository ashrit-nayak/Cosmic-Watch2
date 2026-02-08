"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  getAsteroidByDesignation,
  getRisk,
  addToWatchlist,
  removeFromWatchlist,
  getWatchlist,
  type NormalizedAsteroid,
  type RiskResult,
} from "@/lib/api";
import HazardBadge from "@/components/HazardBadge";

const OrbitViewer = dynamic(() => import("@/components/OrbitViewer"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      <span className="text-[var(--muted)]">Loading 3D orbit…</span>
    </div>
  ),
});

export default function AsteroidPage() {
  const params = useParams();
  const designation = decodeURIComponent((params.designation as string) ?? "");
  const [asteroid, setAsteroid] = useState<NormalizedAsteroid | null>(null);
  const [risk, setRisk] = useState<RiskResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [onWatchlist, setOnWatchlist] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [watchlistError, setWatchlistError] = useState<string | null>(null);

  useEffect(() => {
    if (!designation) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([
      getAsteroidByDesignation(designation),
      getRisk(designation).catch(() => null),
      getWatchlist()
        .then((wl) => {
          setIsAuthenticated(true);
          return wl;
        })
        .catch(() => {
          setIsAuthenticated(false);
          return { watchlist: [] };
        }),
    ])
      .then(([ast, riskRes, wl]) => {
        if (cancelled) return;
        setAsteroid(ast);
        setRisk(riskRes ?? null);
        setOnWatchlist((wl.watchlist ?? []).some((e: { designation: string }) => e.designation === designation));
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [designation]);

  async function toggleWatchlist() {
    if (!asteroid) return;
    setWatchlistError(null);
    if (!isAuthenticated) {
      window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/auth/login/google`;
      return;
    }
    setWatchlistLoading(true);
    try {
      if (onWatchlist) {
        await removeFromWatchlist(asteroid.designation);
        setOnWatchlist(false);
      } else {
        await addToWatchlist(asteroid.designation, asteroid.fullName, asteroid);
        setOnWatchlist(true);
      }
      window.dispatchEvent(new CustomEvent("watchlist-updated"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update watchlist";
      if (msg.includes("401") || msg.toLowerCase().includes("unauthorized")) {
        window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/auth/login/google`;
      } else {
        setWatchlistError(msg);
      }
    } finally {
      setWatchlistLoading(false);
    }
  }

  if (loading && !asteroid) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <span className="text-[var(--muted)]">Loading asteroid data…</span>
      </div>
    );
  }
  if (error || !asteroid) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
        <p className="text-[var(--hazard)]">{error ?? "Asteroid not found."}</p>
        <Link href="/" className="mt-2 inline-block text-[var(--accent)] hover:underline">
          ← Back to search
        </Link>
      </div>
    );
  }

  const elements = asteroid.orbit?.elements ?? {};
  const period = asteroid.orbit?.periodDays;
  const moid = asteroid.moidAu ?? asteroid.orbit?.moid;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--accent)]">
            ← Search
          </Link>
          <h1 className="mt-1 text-2xl font-bold">{asteroid.fullName}</h1>
          <p className="text-[var(--muted)]">Designation: {asteroid.designation}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <HazardBadge
              pha={asteroid.pha}
              riskLevel={risk?.riskLevel}
              riskIndex={risk?.riskIndex}
            />
            {asteroid.orbitClass && (
              <span className="rounded bg-[var(--surface)] px-2 py-0.5 text-xs text-[var(--muted)]">
                {asteroid.orbitClass.name}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {watchlistError && (
            <span className="text-xs text-[var(--hazard)]">{watchlistError}</span>
          )}
          <button
            onClick={toggleWatchlist}
            disabled={watchlistLoading}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm hover:bg-[var(--border)] disabled:opacity-50"
          >
            {onWatchlist
              ? "Remove from watchlist"
              : isAuthenticated
                ? "Add to watchlist"
                : "Sign in to add to watchlist"}
          </button>
        </div>
      </div>

      {risk && (
        <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-lg font-semibold">Risk Index</h2>
          <p className="text-[var(--muted)]">
            {risk.riskLevel} – score {risk.riskIndex}/100
          </p>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-lg font-semibold">3D Orbit</h2>
        <OrbitViewer asteroid={asteroid} className="h-[400px]" />
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-lg font-semibold">Orbital elements</h2>
          <dl className="mt-2 space-y-1 text-sm">
            {period != null && <Row label="Period" value={`${period} d`} />}
            {moid != null && <Row label="Earth MOID" value={`${moid} au`} />}
            {elements.a && <Row label="a" value={`${elements.a.value} ${elements.a.unit ?? "au"}`} />}
            {elements.e && <Row label="e" value={String(elements.e.value)} />}
            {elements.i && <Row label="i" value={`${elements.i.value}°`} />}
          </dl>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-lg font-semibold">Close approaches (Earth)</h2>
          {asteroid.caData?.length ? (
            <ul className="mt-2 space-y-1 text-sm">
              {asteroid.caData.slice(0, 5).map((ca, i) => (
                <li key={i}>
                  {ca.date} – {ca.distAu.toFixed(4)} au ({ca.vRelKmS?.toFixed(2)} km/s)
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[var(--muted)]">No close approach data in response.</p>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="text-lg font-semibold">Discussion (Chat)</h2>
        <p className="text-sm text-[var(--muted)]">
          Connect to asteroid-specific chat via WebSocket (configure NEXT_PUBLIC_WS_URL and chat service).
        </p>
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
