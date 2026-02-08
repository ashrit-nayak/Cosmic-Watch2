"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { searchAsteroid, getMe, type UserProfile } from "@/lib/api";
import WelcomeIntro from "@/components/WelcomeIntro";
import FeaturedAsteroidCards from "@/components/FeaturedAsteroidCards";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const INTRO_SEEN_KEY = "cosmic_intro_seen";

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [multiple, setMultiple] = useState<{ designation: string; name: string }[] | null>(null);
  const [showIntro, setShowIntro] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = sessionStorage.getItem(INTRO_SEEN_KEY);
    setShowIntro(seen !== "1");
  }, []);

  useEffect(() => {
    getMe()
      .then((u) => setUser(u))
      .catch(() => setUser(null));
  }, []);

  function handleIntroComplete() {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    setShowIntro(false);
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setMultiple(null);
    try {
      const result = await searchAsteroid(q);
      if ("multiple" in result && result.multiple && result.list?.length) {
        setMultiple(result.list);
      } else if ("designation" in result && typeof (result as { designation: string }).designation === "string") {
        const des = (result as { designation: string }).designation;
        router.push(`/asteroid/${encodeURIComponent(des)}`);
      } else if ("id" in result && typeof (result as { id: string; designation?: string }).id === "string") {
        const r = result as { id: string; designation?: string };
        router.push(`/asteroid/${encodeURIComponent(r.designation ?? r.id)}`);
      }
    } catch (err) {
      console.error(err);
      setMultiple([{ designation: "", name: "No results or API error. Try a different search." }]);
    } finally {
      setLoading(false);
    }
  }

  const quickSearches = [
    { label: "Apophis", q: "Apophis" },
    { label: "433 Eros", q: "433" },
    { label: "Bennu", q: "Bennu" },
    { label: "99942", q: "99942" },
  ];

  return (
    <>
      {/* 3D intro overlay – main content stays in DOM underneath */}
      {showIntro && <WelcomeIntro onComplete={handleIntroComplete} />}
      <div className="space-y-10" aria-hidden={showIntro}>
      {/* Login / Sign up section – only when not logged in */}
      {!user && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-lg">
          <h2 className="text-xl font-semibold text-[var(--foreground)]">Login or Sign up</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Create an account or sign in to save asteroids to your watchlist and track risks.
          </p>
          <a
            href={`${API_URL}/api/auth/login/google`}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 font-medium text-white hover:bg-[var(--accent-dim)]"
          >
            Sign in with Google
          </a>
        </section>
      )}

      {/* Hero + Search */}
      <section className="space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
            Interstellar Asteroid Tracker & Risk Analyzer
          </h1>
          <p className="mt-2 text-[var(--muted)]">
            Search by name or designation (e.g. Apophis, 433, 99942)
          </p>
        </div>

        <form onSubmit={handleSearch} className="mx-auto max-w-2xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Asteroid name or designation"
              className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[var(--accent)] px-6 py-3 font-medium text-white hover:bg-[var(--accent-dim)] disabled:opacity-50"
            >
              {loading ? "Searching…" : "Search"}
            </button>
          </div>
        </form>

        {/* Quick search chips */}
        <div className="flex flex-wrap justify-center gap-2">
          <span className="text-sm text-[var(--muted)]">Try:</span>
          {quickSearches.map(({ label, q }) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuery(q);
                setMultiple(null);
              }}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm text-[var(--foreground)] hover:border-[var(--accent)] hover:bg-[var(--surface)]/90"
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Features strip */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/60 py-6">
        <div className="flex flex-wrap justify-center gap-8 text-center">
          <div>
            <span className="block text-2xl font-semibold text-[var(--accent)]">3D Orbits</span>
            <span className="text-sm text-[var(--muted)]">Visualize asteroid paths</span>
          </div>
          <div>
            <span className="block text-2xl font-semibold text-[var(--accent)]">Risk Analysis</span>
            <span className="text-sm text-[var(--muted)]">NEO & PHA assessment</span>
          </div>
          <div>
            <span className="block text-2xl font-semibold text-[var(--accent)]">Watchlist</span>
            <span className="text-sm text-[var(--muted)]">Track your asteroids</span>
          </div>
        </div>
      </section>

      {/* Featured asteroids – JPL API data */}
      <FeaturedAsteroidCards />

      {/* Multiple results */}
      {multiple && multiple.length > 0 && (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="mb-2 text-sm text-[var(--muted)]">Multiple matches – select one:</p>
          <ul className="space-y-1">
            {multiple.map((item) =>
              item.designation ? (
                <li key={item.designation}>
                  <a
                    href={`/asteroid/${encodeURIComponent(item.designation)}`}
                    className="text-[var(--accent)] hover:underline"
                  >
                    {item.name} ({item.designation})
                  </a>
                </li>
              ) : (
                <li key="msg" className="text-[var(--muted)]">
                  {item.name}
                </li>
              )
            )}
          </ul>
        </div>
      )}
    </div>
    </>
  );
}
