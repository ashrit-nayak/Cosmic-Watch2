import { config } from "dotenv";
import { resolve } from "path";
config({ path: resolve(__dirname, "../../.env") });

import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { createProxyMiddleware } from "http-proxy-middleware";
import { authMiddleware, optionalAuth } from "./authMiddleware";

const app = express();
const PORT = process.env.PORT || 4000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: "Too many requests" },
});
app.use("/api/", limiter);

const dataServiceUrl = process.env.DATA_SERVICE_URL || "http://localhost:4001";
const riskServiceUrl = process.env.RISK_SERVICE_URL || "http://localhost:4002";
const authServiceUrl = process.env.AUTH_SERVICE_URL || "http://localhost:5000";
const chatServiceUrl = process.env.CHAT_SERVICE_URL || "http://localhost:4004";
const notificationServiceUrl =
  process.env.NOTIFICATION_SERVICE_URL || "http://localhost:4005";

// Health
app.get("/health", (_, res) => res.json({ status: "ok", service: "gateway" }));

// Proxy to Data Fetching Service (asteroids)
app.use(
  "/api/asteroids",
  createProxyMiddleware({
    target: dataServiceUrl,
    changeOrigin: true,
    pathRewrite: { "^/api/asteroids": "" },
  })
);

// Proxy to Risk Service
app.use(
  "/api/risk",
  createProxyMiddleware({
    target: riskServiceUrl,
    changeOrigin: true,
    pathRewrite: { "^/api/risk": "" },
  })
);

// Proxy to Auth Service (no path rewrite; auth service mounts at /api/auth)
app.use(
  "/api/auth",
  createProxyMiddleware({
    target: authServiceUrl,
    changeOrigin: true,
  })
);

// Proxy to Notification Service
app.use(
  "/api/notifications",
  optionalAuth,
  createProxyMiddleware({
    target: notificationServiceUrl,
    changeOrigin: true,
    pathRewrite: { "^/api/notifications": "" },
  })
);

// Chat WebSocket is handled by Chat service; gateway can proxy HTTP upgrade or frontend connects directly to chat in dev
app.use(
  "/api/chat",
  createProxyMiddleware({
    target: chatServiceUrl,
    changeOrigin: true,
    pathRewrite: { "^/api/chat": "" },
  })
);

app.listen(PORT, () => {
  console.log(`Cosmic Watch Gateway listening on port ${PORT}`);
});
