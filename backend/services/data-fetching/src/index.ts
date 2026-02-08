import express from "express";
import { fetchBySearchString } from "./jplClient";
import { normalizeSbdbResponse } from "./normalize";
import { get, set, cacheKey } from "./cache";
import type { NormalizedAsteroid } from "./normalize";

const app = express();
const PORT = process.env.PORT || 4001;

app.use(express.json());

// Search: GET /?sstr=Apophis or GET /search?q=Apophis
app.get(["/", "/search"], async (req, res) => {
  const q = (req.query.sstr ?? req.query.q ?? "").toString().trim();
  if (!q) {
    res.status(400).json({ error: "Missing query: sstr or q" });
    return;
  }

  const opts = {
    neo: (req.query.neo ?? "1") === "1",
    caData: (req.query["ca-data"] ?? req.query.caData ?? "1") === "1",
    physPar: (req.query["phys-par"] ?? req.query.physPar ?? "1") === "1",
  };
  const key = cacheKey(q, JSON.stringify(opts));
  const cached = get<NormalizedAsteroid>(key);
  if (cached) {
    return res.json(cached);
  }

  try {
    const raw = await fetchBySearchString(q, opts);
    if (raw.code === 300 && raw.list) {
      return res.json({
        multiple: true,
        message: raw.message,
        list: raw.list.map((l) => ({ designation: l.pdes, name: l.name })),
      });
    }
    const normalized = normalizeSbdbResponse(raw);
    if (normalized) {
      set(key, normalized);
      return res.json(normalized);
    }
    res.status(404).json({ error: "Object not found", query: q });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({
      error: "Failed to fetch from JPL SBDB",
      detail: message,
    });
  }
});

// By designation: GET /des/:des
app.get("/des/:des", async (req, res) => {
  const des = req.params.des?.trim();
  if (!des) {
    res.status(400).json({ error: "Missing designation" });
    return;
  }

  const key = cacheKey(`des:${des}`, "ca,phys");
  const cached = get<NormalizedAsteroid>(key);
  if (cached) {
    return res.json(cached);
  }

  try {
    const { fetchByDesignation } = await import("./jplClient");
    const raw = await fetchByDesignation(des, { caData: true, physPar: true });
    const normalized = normalizeSbdbResponse(raw);
    if (normalized) {
      set(key, normalized);
      return res.json(normalized);
    }
    res.status(404).json({ error: "Object not found", designation: des });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(502).json({
      error: "Failed to fetch from JPL SBDB",
      detail: message,
    });
  }
});

app.get("/health", (_, res) =>
  res.json({ status: "ok", service: "data-fetching" })
);

app.listen(PORT, () => {
  console.log(`Data Fetching Service listening on port ${PORT}`);
});
