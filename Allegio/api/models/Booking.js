import mongoose from "mongoose";

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name, required: true });

const BookingSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true },
    user: { ...ref("User"), index: true },
    hotel: { ...ref("Hotel"), index: true },
    checkIn: { type: String, required: true },
    checkOut: { type: String, required: true },
    guests: { type: Number, required: true },
    contact: { name: { type: String, required: true }, phone: { type: String, required: true } },
    requests: { type: String, default: "" },
    // Title and price are copied, so later edits to a room do not rewrite what was agreed.
    rooms: [{ _id: false, room: ref("Room"), unit: String, title: String, price: Number }],
    total: { type: Number, required: true },
    status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
    reviewed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Booking", BookingSchema);
