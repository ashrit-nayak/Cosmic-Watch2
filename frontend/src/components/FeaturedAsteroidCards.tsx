"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  searchAsteroid,
  getAsteroidByDesignation,
  getRisk,
  type NormalizedAsteroid,
  type RiskResult,
} from "@/lib/api";
import HazardBadge from "./HazardBadge";

const FEATURED_NAMES = ["Apophis", "Bennu", "Ryugu"];

type AsteroidWithRisk = {
  asteroid: NormalizedAsteroid;
  risk: RiskResult | null;
};

async function fetchAsteroidWithRisk(name: string): Promise<AsteroidWithRisk | null> {
  try {
    const result = await searchAsteroid(name);
    let asteroid: NormalizedAsteroid;
    if ("multiple" in result && result.multiple && result.list?.length) {
      const first = result.list[0];
      if (!first?.designation) return null;
      asteroid = await getAsteroidByDesignation(first.designation);
    } else if ("designation" in result || "id" in result) {
      asteroid = result as NormalizedAsteroid;
    } else {
      return null;
    }
    const risk = await getRisk(asteroid.designation).catch(() => null);
    return { asteroid, risk };
  } catch {
    return null;
  }
}

function formatDiameter(physPar: Record<string, number | string | null>): string | null {
  const d = physPar.diameter ?? physPar.diameter_km;
  if (d == null) return null;
  const n = typeof d === "string" ? parseFloat(d) : d;
  if (isNaN(n)) return null;
  return n >= 1 ? `${n.toFixed(2)} km` : `${(n * 1000).toFixed(0)} m`;
}

function AsteroidCard({ data }: { data: AsteroidWithRisk }) {
  const { asteroid, risk } = data;
  const diameter = formatDiameter(asteroid.physPar ?? {});
  const period = asteroid.orbit?.periodDays;
  const moid = asteroid.moidAu ?? asteroid.orbit?.moid;
  const nextCa = asteroid.caData?.find((ca) => ca.body === "Earth");

  return (
    <Link
      href={`/asteroid/${encodeURIComponent(asteroid.designation)}`}
      className="group block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg transition-all hover:border-[var(--accent)] hover:shadow-[var(--accent)]/10"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-[var(--foreground)] group-hover:text-[var(--accent)]">
          {asteroid.fullName || asteroid.shortName || asteroid.designation}
        </h3>
        <HazardBadge
          pha={asteroid.pha}
          riskLevel={risk?.riskLevel}
          riskIndex={risk?.riskIndex}
        />
      </div>
      <p className="mt-1 text-sm text-[var(--muted)]">Designation: {asteroid.designation}</p>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        {diameter && (
          <div className="rounded-lg bg-[var(--background)]/60 px-3 py-2">
            <span className="block text-xs text-[var(--muted)]">Diameter</span>
            <span className="font-medium">{diameter}</span>
          </div>
        )}
        {asteroid.orbitClass && (
          <div className="rounded-lg bg-[var(--background)]/60 px-3 py-2">
            <span className="block text-xs text-[var(--muted)]">Orbit class</span>
            <span className="font-medium">{asteroid.orbitClass.name}</span>
          </div>
        )}
        {period != null && (
          <div className="rounded-lg bg-[var(--background)]/60 px-3 py-2">
            <span className="block text-xs text-[var(--muted)]">Orbital period</span>
            <span className="font-medium">{period.toFixed(0)} days</span>
          </div>
        )}
        {moid != null && (
          <div className="rounded-lg bg-[var(--background)]/60 px-3 py-2">
            <span className="block text-xs text-[var(--muted)]">Earth MOID</span>
            <span className="font-medium">{moid.toExponential(2)} au</span>
          </div>
        )}
        {nextCa && (
          <div className="col-span-2 rounded-lg bg-[var(--background)]/60 px-3 py-2">
            <span className="block text-xs text-[var(--muted)]">Next Earth approach</span>
            <span className="font-medium">
              {nextCa.date} – {nextCa.distAu.toFixed(4)} au
            </span>
          </div>
        )}
      </div>

      <p className="mt-3 text-right text-xs text-[var(--accent)] group-hover:underline">
        View details →
      </p>
    </Link>
  );
}

export default function FeaturedAsteroidCards() {
  const [items, setItems] = useState<AsteroidWithRisk[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all(FEATURED_NAMES.map((name) => fetchAsteroidWithRisk(name)))
      .then((results) => {
        if (cancelled) return;
        setItems(results.filter((r): r is AsteroidWithRisk => r != null));
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--foreground)]">
          Featured asteroids
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)]"
            />
          ))}
        </div>
      </section>
    );
  }

  if (items.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">
        Featured asteroids
      </h2>
      <p className="text-sm text-[var(--muted)]">
        Data from JPL Small-Body Database (SBDB)
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((data) => (
          <AsteroidCard key={data.asteroid.designation} data={data} />
        ))}
      </div>
    </section>
  );
}
