import express from "express";
import { requireAdmin } from "../middlewares/auth.js";
import { body, checkId, query, schemas } from "../middlewares/validate.js";
import Booking from "../models/Booking.js";
import Chat from "../models/Chat.js";
import Hotel from "../models/Hotel.js";
import Review from "../models/Review.js";
import Room from "../models/Room.js";
import Token from "../models/Token.js";
import User from "../models/User.js";
import { hasUpcoming } from "../services/bookings.js";
import { sendDecision } from "../services/email.js";
import { createError } from "../services/errors.js";
import { updateRating } from "../services/reviews.js";
import { contains } from "../services/search.js";

const router = express.Router();
router.use(requireAdmin);
router.param("id", checkId);

const PAGE = 25;
async function list(find, page) {
  const [items, total] = await Promise.all([
    find.clone().skip((page - 1) * PAGE).limit(PAGE),
    find.model.countDocuments(find.getFilter()),
  ]);
  return { items, total, page, pages: Math.ceil(total / PAGE) };
}

router.get("/hotels", query(schemas.list), async (req, res) => {
  const { page, status, q } = req.valid;
  const find = Hotel.find({ status: status ?? { $ne: "archived" }, ...(q && { name: contains(q) }) });
  res.json(await list(find.sort("-createdAt").populate("owner", "username email"), page));
});

router.patch("/hotels/:id", body(schemas.moderation), async (req, res) => {
  const { status, note, featured } = req.valid;
  const hotel = await Hotel.findOne({ _id: req.params.id, status: { $ne: "archived" } });
  if (!hotel) throw createError(404, "Property not found.");
  if (status === "rejected" && !note) throw createError(400, "Tell the host what to change.");
  if (status === "approved" && (!hotel.photos.length || !(await Room.exists({ hotel: hotel._id }))))
    throw createError(409, "A property needs at least one photo and one room before it can go live.");

  const decided = status && status !== hotel.status;
  if (status) hotel.set({ status, note: status === "rejected" ? note : "" });
  if (featured && hotel.status !== "approved") throw createError(409, "Only live properties can be featured.");
  if (featured !== undefined) hotel.featured = featured;
  if (hotel.status !== "approved") hotel.featured = false;
  await hotel.save();
  await hotel.populate("owner", "username email");
  if (decided && hotel.owner) sendDecision(hotel.owner, hotel);
  res.json(hotel);
});

router.get("/users", query(schemas.list), async (req, res) => {
  const { page, q } = req.valid;
  const find = User.find(q ? { $or: [{ username: contains(q) }, { email: contains(q) }] } : {});
  res.json(await list(find.sort("-createdAt"), page));
});

router.delete("/users/:id", async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw createError(404, "User not found.");
  if (user.isAdmin) throw createError(409, "Admin accounts cannot be deleted here.");
  if (await hasUpcoming({ user: user._id }))
    throw createError(409, "This person has upcoming stays. Cancel those first.");
  if (await Hotel.exists({ owner: user._id, status: { $ne: "archived" } }))
    throw createError(409, "This person still has properties. Delete those first.");
  await Token.deleteMany({ user: user._id });
  await Chat.deleteMany({ user: user._id });
  await user.deleteOne();
  res.json({ ok: true });
});

router.get("/bookings", query(schemas.list), async (req, res) => {
  const { page, q } = req.valid;
  const find = Booking.find(q ? { code: q.toUpperCase() } : {});
  res.json(await list(find.sort("-createdAt").populate("hotel", "name city").populate("user", "username email"), page));
});

router.delete("/reviews/:id", async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw createError(404, "Review not found.");
  await updateRating(review.hotel);
  res.json({ ok: true });
});

export default router;
