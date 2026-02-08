const fetch = require("node-fetch");

const JPL_SBDB_BASE =
  process.env.JPL_SBDB_BASE || "https://ssd-api.jpl.nasa.gov/sbdb.api";

export interface JplSbdbResponse {
  signature?: { version: string; source: string };
  code?: number;
  message?: string;
  info?: string;
  count?: number;
  list?: Array<{ pdes: string; name: string; q?: string; moid?: string; class?: string }>;
  object?: Record<string, unknown>;
  orbit?: Record<string, unknown>;
  phys_par?: unknown[];
  ca_data?: unknown[];
}

/**
 * Fetch single object by search string (name or designation).
 * Uses sstr= for flexible search; add &neo=1 for NEO-only, &ca-data=1&ca-body=Earth for close approaches, &phys-par=1 for H/diameter.
 */
export async function fetchBySearchString(
  sstr: string,
  options: { neo?: boolean; caData?: boolean; physPar?: boolean } = {}
): Promise<JplSbdbResponse> {
  const params = new URLSearchParams();
  params.set("sstr", sstr.trim());
  if (options.neo) params.set("neo", "1");
  if (options.caData) {
    params.set("ca-data", "1");
    params.set("ca-body", "Earth");
  }
  if (options.physPar) params.set("phys-par", "1");

  const url = `${JPL_SBDB_BASE}?${params.toString()}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`JPL SBDB API error: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as JplSbdbResponse;
  return data;
}

/**
 * Fetch by designation (des=). Use when you have a precise designation.
 */
export async function fetchByDesignation(
  des: string,
  options: { caData?: boolean; physPar?: boolean } = {}
): Promise<JplSbdbResponse> {
  const params = new URLSearchParams();
  params.set("des", des.trim());
  if (options.caData) {
    params.set("ca-data", "1");
    params.set("ca-body", "Earth");
  }
  if (options.physPar) params.set("phys-par", "1");

  const url = `${JPL_SBDB_BASE}?${params.toString()}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`JPL SBDB API error: ${res.status} ${res.statusText}`);
  }

  return (await res.json()) as JplSbdbResponse;
}
