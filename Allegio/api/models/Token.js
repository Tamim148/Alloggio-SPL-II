import crypto from "node:crypto";
import mongoose from "mongoose";

const HOUR = 60 * 60 * 1000;
export const LIFETIME = { session: 30 * 24 * HOUR, verify: 24 * HOUR, reset: HOUR };

const TokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  purpose: { type: String, enum: Object.keys(LIFETIME), required: true },
  hash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

const hashOf = (token) => crypto.createHash("sha256").update(token).digest("hex");

// MongoDB removes expired documents about once a minute, so every lookup also checks expiresAt.
const live = (token, purpose) => ({ hash: hashOf(token), purpose, expiresAt: { $gt: new Date() } });

TokenSchema.statics.issue = async function (user, purpose) {
  const token = crypto.randomBytes(32).toString("hex");
  if (purpose !== "session") await this.deleteMany({ user, purpose });
  await this.create({ user, purpose, hash: hashOf(token), expiresAt: new Date(Date.now() + LIFETIME[purpose]) });
  return token;
};

TokenSchema.statics.look = function (token, purpose) {
  return this.findOne(live(token, purpose)).populate("user");
};

// Atomic, so a one-time link cannot be used twice.
TokenSchema.statics.consume = function (token, purpose) {
  return this.findOneAndDelete(live(token, purpose)).populate("user");
};

export default mongoose.model("Token", TokenSchema);
