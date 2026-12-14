// Usage: npm run make-admin -- someone@example.com
import mongoose from "mongoose";
import User from "../models/User.js";

const email = process.argv[2]?.toLowerCase();
if (!email || !process.env.MONGO_URI) {
  console.error("Usage: npm run make-admin -- someone@example.com (MONGO_URI must be set in .env)");
  process.exit(1);
}
await mongoose.connect(process.env.MONGO_URI);
// Only a verified address: otherwise anyone could register it first and wait.
const user = await User.findOneAndUpdate({ email, verified: true }, { isAdmin: true });
console.log(user ? `${user.username} is now an admin.` : `No verified account uses ${email}.`);
await mongoose.disconnect();
process.exitCode = user ? 0 : 1;
