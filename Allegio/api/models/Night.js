import mongoose from "mongoose";

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name, required: true });

const NightSchema = new mongoose.Schema({
  room: ref("Room"),
  unit: { type: String, required: true }, // a room number
  date: { type: String, required: true },
  booking: { ...ref("Booking"), index: true },
});

// This index is what makes selling a room twice impossible. See docs/ARCHITECTURE.md.
NightSchema.index({ room: 1, unit: 1, date: 1 }, { unique: true });

export default mongoose.model("Night", NightSchema);
