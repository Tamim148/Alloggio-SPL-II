import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { endSession, requireUser, startSession } from "../middlewares/auth.js";
import { body, schemas } from "../middlewares/validate.js";
import Token from "../models/Token.js";
import User from "../models/User.js";
import { isOn } from "../services/advisor.js";
import { appUrl, sendReset, sendVerify } from "../services/email.js";
import { createError } from "../services/errors.js";

const router = express.Router();
const COST = 12;
const DUMMY_HASH = bcrypt.hashSync("no such user", COST); // keeps failed sign-ins equally slow

const limited = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  handler: (req, res, next) => next(createError(429, "Too many attempts. Please wait 15 minutes and try again.")),
});

const present = (user) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  verified: user.verified,
  isAdmin: user.isAdmin,
  createdAt: user.createdAt,
});

async function assertNameFree(username, exceptId) {
  if (await User.exists({ username, _id: { $ne: exceptId } })) throw createError(409, "That username is taken.");
}

router.get("/me", (req, res) =>
  res.json({ user: req.user ? present(req.user) : null, google: Boolean(process.env.GOOGLE_CLIENT_ID), advisor: isOn() })
);

router.post("/register", limited, body(schemas.register), async (req, res) => {
  const { username, email, password } = req.valid;
  if (await User.exists({ email })) throw createError(409, "An account with this email already exists. Sign in instead.");
  await assertNameFree(username);
  const user = await User.create({ username, email, password: await bcrypt.hash(password, COST) });
  await sendVerify(user, await Token.issue(user._id, "verify"));
  await startSession(res, user);
  res.status(201).json({ user: present(user) });
});

router.post("/login", limited, body(schemas.login), async (req, res) => {
  const { login, password } = req.valid;
  const user = await User.findOne(login.includes("@") ? { email: login.toLowerCase() } : { username: login }).select("+password");
  const matches = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  if (!matches || !user?.password) throw createError(401, "Wrong username, email or password.");
  await startSession(res, user);
  res.json({ user: present(user) });
});

router.post("/logout", async (req, res) => {
  await endSession(req, res);
  res.json({ ok: true });
});

router.post("/resend-verification", limited, requireUser, async (req, res) => {
  if (!req.user.verified) await sendVerify(req.user, await Token.issue(req.user._id, "verify"));
  res.json({ ok: true });
});

router.post("/verify-email", limited, body(schemas.token), async (req, res) => {
  const token = await Token.consume(req.valid.token, "verify");
  if (!token?.user) throw createError(400, "This link has expired or was already used. Sign in to get a new one.");
  await User.updateOne({ _id: token.user._id }, { verified: true });
  res.json({ ok: true });
});

router.post("/forgot-password", limited, body(schemas.email), async (req, res) => {
  // The answer is sent first, so neither its text nor its timing says whether the account exists.
  res.json({ ok: true });
  try {
    const user = await User.findOne({ email: req.valid.email });
    if (user) await sendReset(user, await Token.issue(user._id, "reset"));
  } catch (err) {
    console.error("Password reset request failed:", err);
  }
});

router.post("/reset-password", limited, body(schemas.reset), async (req, res) => {
  const token = await Token.consume(req.valid.token, "reset");
  if (!token?.user) throw createError(400, "This link has expired or was already used. Ask for a new one.");
  // Opening the link proves the person reads this inbox, so it also verifies the email.
  await User.updateOne({ _id: token.user._id }, { password: await bcrypt.hash(req.valid.password, COST), verified: true });
  await Token.deleteMany({ user: token.user._id });
  res.json({ ok: true });
});

router.patch("/me", limited, requireUser, body(schemas.account), async (req, res) => {
  const { username, currentPassword, newPassword } = req.valid;
  const user = await User.findById(req.user._id).select("+password");
  if (newPassword) {
    if (user.password && !(await bcrypt.compare(currentPassword || "", user.password)))
      throw createError(400, "Your current password is not correct.");
    user.password = await bcrypt.hash(newPassword, COST);
  }
  if (username) {
    await assertNameFree(username, user._id);
    user.username = username;
  }
  await user.save();
  if (newPassword) await Token.deleteMany({ user: user._id, _id: { $ne: req.session._id } });
  res.json({ user: present(user) });
});

// ---- Google sign-in ----

const callbackUrl = () => `${appUrl()}/api/auth/google/callback`;

async function freeUsername(displayName) {
  const base = (displayName || "").replace(/[@<>]/g, "").trim().slice(0, 24).padEnd(3, "_");
  let name = base;
  while (await User.exists({ username: name })) name = `${base}-${crypto.randomInt(10_000)}`;
  return name;
}

export async function userFromGoogle({ sub, email, email_verified, name }) {
  if (!email || email_verified !== true) throw createError(400, "Google has not verified this email address.");
  const user = (await User.findOne({ googleId: sub })) ?? (await User.findOne({ email: email.toLowerCase() }));
  if (!user) return User.create({ username: await freeUsername(name), email, googleId: sub, verified: true });
  if (!user.verified) {
    // Someone may have registered this address without owning it: lock them out.
    await Token.deleteMany({ user: user._id });
    await User.updateOne({ _id: user._id }, { $unset: { password: 1 } });
  }
  return user.set({ googleId: sub, verified: true }).save();
}

router.get("/google", (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) return res.redirect(`${appUrl()}/login?error=google`);
  const state = crypto.randomBytes(16).toString("hex");
  res.cookie("gstate", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60 * 1000,
  });
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: callbackUrl(),
    response_type: "code",
    scope: "openid email profile",
    state,
  });
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return res.json();
}

router.get("/google/callback", async (req, res) => {
  const { gstate } = req.cookies;
  res.clearCookie("gstate");
  try {
    if (!gstate || gstate !== req.query.state || typeof req.query.code !== "string") throw new Error("state mismatch");
    const { access_token } = await fetchJson("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        code: req.query.code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: callbackUrl(),
        grant_type: "authorization_code",
      }),
    });
    const profile = await fetchJson("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { authorization: `Bearer ${access_token}` },
    });
    await startSession(res, await userFromGoogle(profile));
    res.redirect(`${appUrl()}/`);
  } catch (err) {
    console.error("Google sign-in failed:", err.message);
    res.redirect(`${appUrl()}/login?error=google`);
  }
});

export default router;
