import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false }, // bcrypt hash; absent for Google-only accounts
    isAdmin: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    googleId: { type: String, select: false },
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
