import Token, { LIFETIME } from "../models/Token.js";
import { createError } from "../services/errors.js";

const COOKIE = "sid";
export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
});

export async function startSession(res, user) {
  const token = await Token.issue(user._id, "session");
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: LIFETIME.session });
}

export async function endSession(req, res) {
  await req.session?.deleteOne();
  res.clearCookie(COOKIE, cookieOptions());
}

/** Runs on every API request. Reading the user each time means lost rights apply at once. */
export async function loadUser(req, res, next) {
  const token = req.cookies[COOKIE];
  if (typeof token === "string" && token) {
    const session = await Token.look(token, "session");
    if (session?.user) {
      req.session = session;
      req.user = session.user;
    }
  }
  next();
}

export function requireUser(req, res, next) {
  next(req.user ? undefined : createError(401, "Please sign in first."));
}

export const requireVerified = [
  requireUser,
  (req, res, next) =>
    next(req.user.verified ? undefined : createError(403, "Please confirm your email address first. We sent you a link.")),
];

export const requireAdmin = [
  requireUser,
  (req, res, next) => next(req.user.isAdmin ? undefined : createError(403, "Only admins can do this.")),
];
