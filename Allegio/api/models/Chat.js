import mongoose from "mongoose";

export const CHAT_LIFETIME = 7 * 24 * 60 * 60 * 1000;

const ChatSchema = new mongoose.Schema({
  token: { type: String, required: true, unique: true }, // in the visitor's cookie
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }, // once they are signed in
  // Both are JSON text. Claude refuses a history that was changed in any way, and a plain string cannot be.
  messages: [String], // what we and Claude sent each other
  items: [String], // what the pane showed
  turns: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export default mongoose.model("Chat", ChatSchema);
