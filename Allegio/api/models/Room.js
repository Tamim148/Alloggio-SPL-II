import mongoose from "mongoose";

const RoomSchema = new mongoose.Schema(
  {
    hotel: { type: mongoose.Schema.Types.ObjectId, ref: "Hotel", required: true, index: true },
    title: { type: String, required: true },
    desc: { type: String, default: "" },
    price: { type: Number, required: true, min: 1 }, // whole taka per night
    maxPeople: { type: Number, required: true, min: 1 },
    roomNumbers: { type: [String], required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Room", RoomSchema);
