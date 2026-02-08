/**
 * Risk Index: 0–100 normalized score based on:
 * - Diameter (larger = higher risk)
 * - Velocity (relative to Earth)
 * - Miss distance (MOID; smaller = higher risk)
 * - PHA flag (potentially hazardous)
 */

export interface RiskInputs {
  diameterKm: number | null;
  velocityKmS: number | null;
  moidAu: number | null;
  pha: boolean;
  /** Closest approach distance (au) if available */
  minDistAu?: number | null;
}

export function computeRiskIndex(inputs: RiskInputs): number {
  let score = 0;

  // Diameter: assume 0–2 km maps to 0–30 points (log scale)
  if (inputs.diameterKm != null && inputs.diameterKm > 0) {
    const d = Math.min(inputs.diameterKm, 2);
    score += Math.log1p(d * 5) * 12;
  }

  // Velocity: higher v_rel => more energy. 0–30 km/s -> 0–20 points
  if (inputs.velocityKmS != null && inputs.velocityKmS > 0) {
    const v = Math.min(inputs.velocityKmS, 30);
    score += (v / 30) * 20;
  }

  // MOID: smaller = closer potential impact. 0.05 au = high, 0.5 au = low
  if (inputs.moidAu != null && inputs.moidAu >= 0) {
    if (inputs.moidAu < 0.05) score += 25;
    else if (inputs.moidAu < 0.1) score += 20;
    else if (inputs.moidAu < 0.2) score += 15;
    else if (inputs.moidAu < 0.5) score += 8;
  }

  // Closest approach distance (from ca_data) if provided
  const dist = inputs.minDistAu ?? inputs.moidAu;
  if (dist != null && dist >= 0 && score < 50) {
    if (dist < 0.02) score += 15;
    else if (dist < 0.05) score += 10;
  }

  // PHA flag: +15
  if (inputs.pha) score += 15;

  return Math.min(100, Math.round(Math.min(100, score)));
}

export function getRiskLevel(index: number): "low" | "moderate" | "high" | "critical" {
  if (index >= 70) return "critical";
  if (index >= 45) return "high";
  if (index >= 20) return "moderate";
  return "low";
}
