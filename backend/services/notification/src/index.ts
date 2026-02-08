import express from "express";
import fetch from "node-fetch";

const app = express();
const PORT = process.env.PORT || 4005;
const DATA_SERVICE_URL = process.env.DATA_SERVICE_URL || "http://localhost:4001";
const RISK_SERVICE_URL = process.env.RISK_SERVICE_URL || "http://localhost:4002";

app.use(express.json());

// In-memory subscriptions: userId -> { designations, riskThreshold }
const subscriptions = new Map<
  string,
  { designations: string[]; riskThreshold: number }
>();

// GET / – list my subscriptions
app.get("/", (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const sub = subscriptions.get(userId);
  res.json({
    subscriptions: sub
      ? {
          designations: sub.designations,
          riskThreshold: sub.riskThreshold,
        }
      : { designations: [], riskThreshold: 50 },
  });
});

// POST /subscribe – body: { designations: string[], riskThreshold?: number }
app.post("/subscribe", (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { designations, riskThreshold } = req.body ?? {};
  const list = Array.isArray(designations)
    ? designations.map((d) => String(d).trim()).filter(Boolean)
    : [];
  subscriptions.set(userId, {
    designations: [...new Set(list)],
    riskThreshold: typeof riskThreshold === "number" ? riskThreshold : 50,
  });
  res.json({ ok: true, subscriptions: subscriptions.get(userId) });
});

// POST /alerts/check – body: { designation } – returns risk and close-approach summary (for polling or internal use)
app.post("/alerts/check", async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  const { designation } = req.body ?? {};
  if (!designation?.trim()) {
    return res.status(400).json({ error: "designation required" });
  }
  try {
    const [dataRes, riskRes] = await Promise.all([
      (fetch as any)(`${DATA_SERVICE_URL}/?sstr=${encodeURIComponent(designation)}&ca-data=1&phys-par=1`),
      (fetch as any)(`${RISK_SERVICE_URL}/?sstr=${encodeURIComponent(designation)}`),
    ]);
    const data = dataRes.ok ? await dataRes.json() : null;
    const risk = riskRes.ok ? await riskRes.json() : null;
    const sub = subscriptions.get(userId);
    const threshold = sub?.riskThreshold ?? 50;
    const alert =
      risk?.riskIndex >= threshold ||
      (Array.isArray(data?.caData) && data.caData.length > 0 && data.caData[0]?.distAu < 0.05);
    res.json({
      designation,
      riskIndex: risk?.riskIndex ?? null,
      riskLevel: risk?.riskLevel ?? null,
      nextCloseApproach: data?.caData?.[0] ?? null,
      alert,
    });
  } catch (e) {
    res.status(502).json({
      error: "Failed to check alerts",
      detail: e instanceof Error ? e.message : "Unknown error",
    });
  }
});

function getUserId(req: express.Request): string | null {
  const auth = req.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return null;
  try {
    const jwt = require("jsonwebtoken");
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev-secret") as { sub: string };
    return decoded.sub;
  } catch {
    return null;
  }
}

app.get("/health", (_, res) =>
  res.json({ status: "ok", service: "notification" })
);

app.listen(PORT, () => {
  console.log(`Notification Service listening on port ${PORT}`);
});
