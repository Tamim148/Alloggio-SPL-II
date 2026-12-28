import crypto from "node:crypto";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { cookieOptions } from "../middlewares/auth.js";
import { body, schemas } from "../middlewares/validate.js";
import Chat, { CHAT_LIFETIME } from "../models/Chat.js";
import { answer, isOn, isPretend, itemsOf } from "../services/advisor.js";
import { createError } from "../services/errors.js";

const router = express.Router();
const COOKIE = "chat";
const MAX_TURNS = 40; // every message sends the whole chat again, so an endless one gets slow and dear
const HOUR = 60 * 60 * 1000;

// Every message costs money, whoever sends it: one limit per visitor and one for the whole site.
const limit = (options, message) =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test",
    handler: (req, res, next) => next(createError(429, message)),
    ...options,
  });
const perVisitor = limit({ windowMs: HOUR, limit: 40 }, "That is a lot of questions. Please take a break and come back in an hour.");
const wholeSite = limit(
  { windowMs: 24 * HOUR, limit: 500, keyGenerator: () => "site" },
  "The advisor has answered all it can today. The search still works, and the advisor is back tomorrow."
);

router.use((req, res, next) => next(isOn() ? undefined : createError(404, "The advisor is not available on this site.")));

/** The visitor's chat. One that belongs to an account is only found by that account, so signing out hides it. */
async function findChat(req) {
  const token = req.cookies[COOKIE];
  if (typeof token !== "string" || !token) return null;
  const chat = await Chat.findOne({ token, expiresAt: { $gt: new Date() } });
  if (!chat || (chat.user && !chat.user.equals(req.user?._id))) return null;
  if (!chat.user && req.user) await chat.set({ user: req.user._id }).save();
  return chat;
}

async function startChat(req, res) {
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: CHAT_LIFETIME });
  return Chat.create({ token, user: req.user?._id, expiresAt: new Date(Date.now() + CHAT_LIFETIME) });
}

router.get("/", async (req, res) => {
  const chat = await findChat(req);
  res.json({ items: chat ? await itemsOf(chat, req.user) : [], pretend: isPretend() });
});

/** Answers with one JSON object per line, sent as things happen. */
router.post("/", body(schemas.advisor), perVisitor, wholeSite, async (req, res) => {
  const chat = (await findChat(req)) ?? (await startChat(req, res));
  if (chat.turns >= MAX_TURNS) throw createError(409, "This chat has grown long. Start a new one to go on.");

  res.set({ "Content-Type": "application/x-ndjson", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
  res.flushHeaders();
  const left = new AbortController(); // leaving the site stops Claude, and the bill
  res.on("close", () => left.abort());
  const emit = (event) => res.write(`${JSON.stringify(event)}\n`);
  try {
    await answer({ chat, user: req.user, ...req.valid, emit, signal: left.signal });
    emit({ type: "done" });
  } catch (err) {
    if (left.signal.aborted) return;
    console.error("Advisor:", err);
    emit({ type: "error", message: "The advisor could not finish that answer. Please send it again." });
  }
  res.end();
});

router.delete("/", async (req, res) => {
  const chat = await findChat(req);
  await chat?.deleteOne();
  res.clearCookie(COOKIE, cookieOptions());
  res.json({ ok: true });
});

export default router;
