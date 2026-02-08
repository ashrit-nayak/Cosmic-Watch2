import type { JplSbdbResponse } from "./jplClient.js";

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
  orbit: NormalizedOrbit | null;
  physPar: Record<string, number | string | null>;
  caData: NormalizedCloseApproach[];
  moidAu: number | null;
  source: string;
}

export interface NormalizedOrbit {
  epoch: number;
  equinox: string;
  elements: Record<string, { value: number; unit: string | null }>;
  periodDays: number | null;
  moid: number | null;
}

export interface NormalizedCloseApproach {
  date: string;
  distAu: number;
  distKm: number;
  vRelKmS: number;
  body: string;
}

function getElement(
  elements: Array<{ name: string; value: string; units: string | null }> | undefined,
  name: string
): { value: number; unit: string | null } | null {
  if (!elements) return null;
  const el = elements.find((e) => e.name === name);
  if (!el || el.value == null) return null;
  const num = parseFloat(String(el.value));
  return isNaN(num) ? null : { value: num, unit: el.units ?? null };
}

function parseNum(val: unknown): number | null {
  if (val == null) return null;
  const n = parseFloat(String(val));
  return isNaN(n) ? null : n;
}

/**
 * Normalize JPL SBDB response into a consistent shape for frontend and Risk Service.
 */
export function normalizeSbdbResponse(raw: JplSbdbResponse): NormalizedAsteroid | null {
  if (raw.code === 300 || raw.message?.includes("more than one object")) {
    return null;
  }
  if (raw.list && !raw.object) {
    return null;
  }
  const obj = raw.object as Record<string, unknown> | undefined;
  const orbit = raw.orbit as Record<string, unknown> | undefined;
  if (!obj) return null;

  const elements = orbit?.elements as Array<{ name: string; value: string; units: string | null }> | undefined;
  const orbitClass = obj.orbit_class as { name: string; code: string } | undefined;

  const elementsMap: Record<string, { value: number; unit: string | null }> = {};
  if (elements) {
    for (const e of elements) {
      const v = parseNum(e.value);
      if (v !== null) elementsMap[e.name] = { value: v, unit: e.units ?? null };
    }
  }

  const periodEl = getElement(elements, "per");
  const moidNum = orbit?.moid != null ? parseNum(orbit.moid) : null;

  let caData: NormalizedCloseApproach[] = [];
  const ca = raw.ca_data as Array<Record<string, unknown>> | undefined;
  if (Array.isArray(ca)) {
    caData = ca.map((c) => ({
      date: String(c.cd ?? c.date ?? ""),
      distAu: parseNum(c.dist) ?? 0,
      distKm: parseNum(c.dist_min) ?? 0,
      vRelKmS: parseNum(c.v_rel) ?? 0,
      body: String(c.body ?? "Earth"),
    })).filter((c) => c.date);
  }

  const physPar: Record<string, number | string | null> = {};
  const phys = raw.phys_par as Array<{ name: string; value: string | number }> | undefined;
  if (Array.isArray(phys)) {
    for (const p of phys) {
      const v = p.value;
      physPar[p.name] = typeof v === "number" ? v : parseNum(v);
    }
  }

  return {
    id: String(obj.des ?? obj.spkid ?? ""),
    spkid: String(obj.spkid ?? ""),
    designation: String(obj.des ?? ""),
    fullName: String(obj.fullname ?? ""),
    shortName: String(obj.shortname ?? obj.fullname ?? ""),
    neo: Boolean(obj.neo),
    pha: Boolean(obj.pha),
    orbitClass: orbitClass
      ? { name: orbitClass.name, code: orbitClass.code }
      : null,
    orbitId: String(obj.orbit_id ?? ""),
    kind: String(obj.kind ?? ""),
    orbit: orbit
      ? {
          epoch: parseNum(orbit.epoch) ?? 0,
          equinox: String(orbit.equinox ?? "J2000"),
          elements: elementsMap,
          periodDays: periodEl?.value ?? null,
          moid: moidNum,
        }
      : null,
    physPar,
    caData,
    moidAu: moidNum,
    source: "JPL SBDB",
  };
}
