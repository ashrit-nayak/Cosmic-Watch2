"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMe, getWatchlist, type UserProfile } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function UserPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [watchlistCount, setWatchlistCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMe()
      .then((u) => {
        setUser(u);
        return getWatchlist();
      })
      .then((res) => setWatchlistCount(res.watchlist?.length ?? 0))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <span className="text-[var(--muted)]">Loading user details…</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
        <h1 className="text-xl font-semibold">User Details</h1>
        <p className="mt-2 text-[var(--muted)]">
          Sign in with Google to view your profile and manage your watchlist.
        </p>
        <a
          href={`${API_URL}/api/auth/login/google`}
          className="mt-4 inline-block rounded-lg bg-[var(--accent)] px-4 py-2 text-white hover:bg-[var(--accent-dim)]"
        >
          Sign in with Google
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">User Details</h1>
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="space-y-4">
          <div>
            <dt className="text-sm text-[var(--muted)]">Name</dt>
            <dd className="mt-1 text-lg font-medium">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">Email</dt>
            <dd className="mt-1">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">User ID</dt>
            <dd className="mt-1 font-mono text-sm text-[var(--muted)]">{user.id}</dd>
          </div>
          <div>
            <dt className="text-sm text-[var(--muted)]">Watchlist</dt>
            <dd className="mt-1">
              <Link
                href="/watchlist"
                className="text-[var(--accent)] hover:underline"
              >
                {watchlistCount} asteroid{watchlistCount !== 1 ? "s" : ""} on watchlist
              </Link>
            </dd>
          </div>
        </div>
      </div>
    </div>
  );
}
