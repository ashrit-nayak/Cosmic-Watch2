const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export interface NormalizedAsteroid {
  id: string;
  spkid: string;
  designation: string;
  fullName: string;
  shortName: string;
  neo: boolean;
  pha: boolean;
  orbitClass: { name: string; code: string } | null;
  orbitId: string;
  kind: string;
  orbit: {
    epoch: number;
    equinox: string;
    elements: Record<string, { value: number; unit: string | null }>;
    periodDays: number | null;
    moid: number | null;
  } | null;
  physPar: Record<string, number | string | null>;
  caData: Array<{
    date: string;
    distAu: number;
    distKm: number;
    vRelKmS: number;
    body: string;
  }>;
  moidAu: number | null;
  source: string;
}

export interface RiskResult {
  designation: string;
  name: string;
  riskIndex: number;
  riskLevel: "low" | "moderate" | "high" | "critical";
  inputs: Record<string, unknown>;
}

export async function searchAsteroid(
  q: string,
  opts?: { neo?: boolean; caData?: boolean; physPar?: boolean }
): Promise<NormalizedAsteroid | { multiple: true; list: { designation: string; name: string }[] }> {
  const params = new URLSearchParams();
  params.set("sstr", q);
  if (opts?.neo !== false) params.set("neo", "1");
  if (opts?.caData !== false) params.set("ca-data", "1");
  if (opts?.physPar !== false) params.set("phys-par", "1");
  const res = await fetch(`${API_URL}/api/asteroids?${params.toString()}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getAsteroidByDesignation(des: string): Promise<NormalizedAsteroid> {
  const res = await fetch(
    `${API_URL}/api/asteroids/des/${encodeURIComponent(des)}`
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function getRisk(designation: string): Promise<RiskResult> {
  const res = await fetch(
    `${API_URL}/api/risk?sstr=${encodeURIComponent(designation)}`
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("cosmic_token");
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
}

export async function getMe(): Promise<UserProfile> {
  const res = await fetch(`${API_URL}/api/auth/me`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export interface WatchlistItem {
  designation: string;
  name: string;
  addedAt: string;
  asteroidData?: {
    fullName?: string;
    shortName?: string;
    neo?: boolean;
    pha?: boolean;
    orbitClass?: { name: string; code: string };
    orbit?: { periodDays?: number; moid?: number };
    physPar?: Record<string, number | string | null>;
    caData?: Array<{ date: string; distAu: number; vRelKmS: number; body: string }>;
    moidAu?: number | null;
  };
}

export async function getWatchlist(): Promise<{ watchlist: WatchlistItem[] }> {
  const res = await fetch(`${API_URL}/api/auth/watchlist`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function addToWatchlist(
  designation: string,
  name?: string,
  asteroidData?: Partial<NormalizedAsteroid>
): Promise<{ watchlist: unknown[] }> {
  const res = await fetch(`${API_URL}/api/auth/watchlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({
      designation,
      name,
      asteroidData: asteroidData
        ? {
            fullName: asteroidData.fullName,
            shortName: asteroidData.shortName,
            neo: asteroidData.neo,
            pha: asteroidData.pha,
            orbitClass: asteroidData.orbitClass,
            orbit: asteroidData.orbit,
            physPar: asteroidData.physPar,
            caData: asteroidData.caData,
            moidAu: asteroidData.moidAu,
          }
        : undefined,
    }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function removeFromWatchlist(designation: string): Promise<{ watchlist: unknown[] }> {
  const res = await fetch(
    `${API_URL}/api/auth/watchlist/${encodeURIComponent(designation)}`,
    { method: "DELETE", headers: getAuthHeaders() }
  );
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
