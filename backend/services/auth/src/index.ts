import { resolve } from "path";
import { config } from "dotenv";
// Load .env: root (MONGODB_URI) -> auth service (PORT=4003, etc.)
config({ path: resolve(__dirname, "../../../../.env") });
config({ path: resolve(__dirname, "../.env") });

import express from "express";
import mongoose from "mongoose";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import jwt from "jsonwebtoken";
import { User } from "./models/User";
import { WatchlistItem } from "./models/WatchlistItem";

const app = express();
const PORT = Number(process.env.PORT) || 4003;

/* ========= REQUIRED ENV (fail fast) ========= */
function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing`);
  return value;
}

const JWT_SECRET = requiredEnv("JWT_SECRET");
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
const FRONTEND_URL = requiredEnv("FRONTEND_URL");
const GOOGLE_CLIENT_ID = requiredEnv("GOOGLE_CLIENT_ID");
const GOOGLE_CLIENT_SECRET = requiredEnv("GOOGLE_CLIENT_SECRET");
const MONGODB_URI = requiredEnv("MONGODB_URI");

/**
 * IMPORTANT:
 * This must be the GATEWAY URL (browser-accessible),
 * not the auth container URL.
 */
const AUTH_CALLBACK_URL =
  process.env.AUTH_CALLBACK_URL || "http://localhost:4000/api/auth/callback/google";

/* ========= MONGODB CONNECT ========= */
mongoose.connect(MONGODB_URI).catch((err) => {
  console.error("MongoDB connection error:", err);
  process.exit(1);
});

app.use(express.json());
app.use(passport.initialize());

/* ========= PASSPORT GOOGLE STRATEGY ========= */
passport.use(
  new GoogleStrategy(
    {
      clientID: GOOGLE_CLIENT_ID,
      clientSecret: GOOGLE_CLIENT_SECRET,
      callbackURL: AUTH_CALLBACK_URL,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      const id = profile.id;
      const email = profile.emails?.[0]?.value ?? "";
      const name = profile.displayName ?? "";

      try {
        let user = await User.findOne({ googleId: id });
        if (!user) {
          user = await User.create({ googleId: id, email, name });
        }
        return done(null, { id: user.googleId, email: user.email, name: user.name });
      } catch (err) {
        return done(err as Error, undefined);
      }
    }
  )
);

/* ========= ROUTES ========= */

const base = "/api/auth";

/**
 * STEP 1: Redirect user to Google
 */
app.get(
  `${base}/login/google`,
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })
);

/**
 * STEP 2: Google redirects back here
 */
app.get(
  `${base}/callback/google`,
  passport.authenticate("google", {
    session: false,
    failureRedirect: `${FRONTEND_URL}/login?error=google_auth_failed`,
  }),
  (req, res) => {
    const user = req.user as { id: string; email: string; name: string };

    const token = jwt.sign(
      { sub: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions
    );

    res.redirect(
      `${FRONTEND_URL}/auth/callback?token=${encodeURIComponent(token)}`
    );
  }
);

/**
 * GET /api/auth/me
 */
app.get(`${base}/me`, async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const user = await User.findOne({ googleId: userId });
  if (!user) return res.status(404).json({ error: "User not found" });

  res.json({ id: user.googleId, email: user.email, name: user.name });
});

/**
 * WATCHLIST ROUTES (MongoDB)
 */
app.get(`${base}/watchlist`, async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const user = await User.findOne({ googleId: userId });
  if (!user) return res.status(404).json({ error: "User not found" });

  const items = await WatchlistItem.find({ userId: user._id })
    .sort({ addedAt: -1 })
    .lean();

  const watchlist = items.map((item) => ({
    designation: item.designation,
    name: item.name,
    addedAt: item.addedAt.toISOString(),
    asteroidData: item.asteroidData,
  }));

  res.json({ watchlist });
});

app.post(`${base}/watchlist`, async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { designation, name, asteroidData } = req.body ?? {};
  if (!designation?.trim()) {
    return res.status(400).json({ error: "designation required" });
  }

  const user = await User.findOne({ googleId: userId });
  if (!user) return res.status(404).json({ error: "User not found" });

  const des = designation.trim();
  const existing = await WatchlistItem.findOne({ userId: user._id, designation: des });
  if (existing) {
    return res.status(201).json({
      watchlist: await getWatchlistForUser(user._id),
    });
  }

  await WatchlistItem.create({
    userId: user._id,
    designation: des,
    name: name?.trim() ?? des,
    asteroidData: asteroidData ?? undefined,
  });

  res.status(201).json({
    watchlist: await getWatchlistForUser(user._id),
  });
});

app.delete(`${base}/watchlist/:designation`, async (req, res) => {
  const userId = getUserId(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const des = decodeURIComponent(req.params.designation);
  const user = await User.findOne({ googleId: userId });
  if (!user) return res.status(404).json({ error: "User not found" });

  await WatchlistItem.deleteOne({ userId: user._id, designation: des });

  res.json({ watchlist: await getWatchlistForUser(user._id) });
});

async function getWatchlistForUser(userId: mongoose.Types.ObjectId) {
  const items = await WatchlistItem.find({ userId }).sort({ addedAt: -1 }).lean();
  return items.map((item) => ({
    designation: item.designation,
    name: item.name,
    addedAt: item.addedAt.toISOString(),
    asteroidData: item.asteroidData,
  }));
}

/* ========= HELPERS ========= */
function getUserId(req: express.Request): string | null {
  const auth = req.headers.authorization;
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { sub: string };
    return decoded.sub;
  } catch {
    return null;
  }
}

app.get("/health", (_, res) =>
  res.json({ status: "ok", service: "auth" })
);

app.listen(PORT, () => {
  console.log(`Auth Service listening on port ${PORT}`);
});
