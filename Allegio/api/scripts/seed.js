// Adds sample data to the database in MONGO_URI. Refuses to touch one that is already in use.
import crypto from "node:crypto";
import mongoose from "mongoose";
import User from "../models/User.js";
import { addSampleData } from "./sample-data.js";

if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set.");
await mongoose.connect(process.env.MONGO_URI);
if (await User.exists({})) {
  console.error("This database already has users, so nothing was added. Use an empty one.");
  process.exitCode = 1;
} else {
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  const password = crypto.randomBytes(9).toString("base64url");
  await addSampleData(password);
  console.log(`Added sample data. Sign in as "traveler", "host" or "admin" with the password: ${password}`);
}
await mongoose.disconnect();
