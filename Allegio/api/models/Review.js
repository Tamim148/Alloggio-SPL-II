import mongoose from "mongoose";

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name, required: true });

const ReviewSchema = new mongoose.Schema(
  {
    booking: { ...ref("Booking"), unique: true },
    hotel: { ...ref("Hotel"), index: true },
    user: ref("User"),
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.model("Review", ReviewSchema);
