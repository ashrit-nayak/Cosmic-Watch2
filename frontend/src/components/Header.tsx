"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getMe, type UserProfile } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    getMe()
      .then((u) => setUser(u))
      .catch(() => setUser(null));
  }, [pathname]);

  function signOut() {
    try {
      localStorage.removeItem("cosmic_token");
    } catch {
      // ignore
    }
    setUser(null);
    router.refresh();
  }

  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-[var(--accent)]"
        >
          Cosmic Watch
        </Link>
        <nav className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link
            href="/"
            className={
              pathname === "/"
                ? "text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }
          >
            Search
          </Link>
          <Link
            href="/watchlist"
            className={
              pathname === "/watchlist"
                ? "text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
            }
          >
            Watchlist
          </Link>
          {user ? (
            <>
              <Link
                href="/user"
                className={
                  pathname === "/user"
                    ? "text-[var(--accent)]"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }
              >
                User Details
              </Link>
              <span className="text-sm text-[var(--muted)]">{user.name}</span>
              <button
                onClick={signOut}
                className="text-sm text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                Sign out
              </button>
            </>
          ) : (
            <a
              href={`${API_URL}/api/auth/login/google`}
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-dim)]"
            >
              Sign in with Google
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}
