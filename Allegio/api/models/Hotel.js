import mongoose from "mongoose";
import { AMENITIES, DESTINATIONS, TYPES, slugs } from "../constants.js";

const HotelSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    type: { type: String, enum: slugs(TYPES), required: true },
    city: { type: String, enum: slugs(DESTINATIONS), required: true },
    address: { type: String, required: true },
    distance: { type: Number, required: true, min: 0 }, // km from the centre
    desc: { type: String, required: true },
    amenities: [{ type: String, enum: slugs(AMENITIES) }],
    photos: [String],
    status: { type: String, enum: ["pending", "approved", "rejected", "archived"], default: "pending", index: true },
    note: { type: String, default: "" }, // why an admin rejected it
    featured: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Hotel", HotelSchema);
