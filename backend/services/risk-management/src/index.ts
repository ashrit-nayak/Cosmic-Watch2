import express from "express";
import fetch from "node-fetch";
import { computeRiskIndex, getRiskLevel } from "./riskEngine";
import type { RiskInputs } from "./riskEngine";

const app = express();
const PORT = process.env.PORT || 4002;
const DATA_SERVICE_URL = process.env.DATA_SERVICE_URL || "http://localhost:4001";

app.use(express.json());
interface AsteroidMatch {
  pdes: string;
  name?: string;
}
interface AsteroidData {
  pha?: boolean;
  moidAu?: number | null;
  physPar?: Record<string, number | string | null>;
  caData?: Array<{ distAu?: number; vRelKmS?: number }>;
  orbit?: { moid?: number | null };
  multiple?: boolean;
  list?: AsteroidMatch[];
}

// GET /?sstr=Apophis or GET /:designation – fetch asteroid from Data Service then compute risk
app.get(["/", "/:designation"], async (req, res) => {
  const sstr = (req.params.designation ?? req.query.sstr ?? req.query.q ?? "").toString().trim();
  if (!sstr) {
    return res.status(400).json({ error: "Missing sstr or designation" });
  }

  try {
    const dataUrl = `${DATA_SERVICE_URL}/?sstr=${encodeURIComponent(sstr)}&neo=1&ca-data=1&phys-par=1`;
    const dataRes = await (fetch as any)(dataUrl);
    if (!dataRes.ok) {
      if (dataRes.status === 404) {
        return res.status(404).json({ error: "Asteroid not found", sstr });
      }
      throw new Error(`${dataRes.status} ${dataRes.statusText}`);
    }
    const data = (await dataRes.json()) as AsteroidData;
    if (data.multiple || data.list) {
      return res.status(400).json({
        error: "Multiple objects matched; specify exact designation",
        list: (data as any).list,
      });
    }

    const diameterKm =
      data.physPar?.diameter != null
        ? Number(data.physPar.diameter)
        : data.physPar?.H != null
        ? estimateDiameterFromH(Number(data.physPar.H))
        : null;
    const moidAu = data.moidAu ?? data.orbit?.moid ?? null;
    const ca = Array.isArray(data.caData) ? data.caData[0] : undefined;
    const velocityKmS = ca?.vRelKmS != null ? Number(ca.vRelKmS) : null;
    const minDistAu = ca?.distAu != null ? Number(ca.distAu) : null;

    const inputs: RiskInputs = {
      diameterKm: diameterKm ?? null,
      velocityKmS: velocityKmS ?? null,
      moidAu: moidAu != null ? Number(moidAu) : null,
      pha: Boolean(data.pha),
      minDistAu: minDistAu ?? null,
    };

    const riskIndex = computeRiskIndex(inputs);
    const level = getRiskLevel(riskIndex);

    res.json({
      designation: (data as any).designation ?? sstr,
      name: (data as any).fullName ?? (data as any).shortName,
      riskIndex,
      riskLevel: level,
      inputs: {
        diameterKm: inputs.diameterKm,
        velocityKmS: inputs.velocityKmS,
        moidAu: inputs.moidAu,
        pha: inputs.pha,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({
      error: "Risk computation failed",
      detail: message,
    });
  }
});

// POST /compute – body: { diameterKm?, velocityKmS?, moidAu?, pha?, minDistAu? }
app.post("/compute", (req, res) => {
  const body = req.body || {};
  const inputs: RiskInputs = {
    diameterKm: body.diameterKm ?? null,
    velocityKmS: body.velocityKmS ?? null,
    moidAu: body.moidAu ?? null,
    pha: Boolean(body.pha),
    minDistAu: body.minDistAu ?? null,
  };
  const riskIndex = computeRiskIndex(inputs);
  const level = getRiskLevel(riskIndex);
  res.json({ riskIndex, riskLevel: level, inputs });
});

app.get("/health", (_, res) =>
  res.json({ status: "ok", service: "risk-management" })
);

function estimateDiameterFromH(H: number): number {
  // Simplified: D ≈ 1329 / 10^(0.2*H) km (albedo 0.15)
  if (typeof H !== "number" || !isFinite(H)) return 0;
  return 1329 / Math.pow(10, 0.2 * H);
}

app.listen(PORT, () => {
  console.log(`Risk Management Service listening on port ${PORT}`);
});
