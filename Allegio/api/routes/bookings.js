import express from "express";
import { requireUser, requireVerified } from "../middlewares/auth.js";
import { body, checkId, schemas } from "../middlewares/validate.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import { cancelBooking, changeDates, createBooking } from "../services/bookings.js";
import { today } from "../services/dates.js";
import { sendBooking } from "../services/email.js";
import { createError } from "../services/errors.js";
import { updateRating } from "../services/reviews.js";

const router = express.Router();
router.param("id", checkId);

const PEOPLE_AND_PLACE = [
  { path: "hotel", select: "name city address photos owner" },
  { path: "user", select: "username email" },
];

/** Loads the booking into req.booking for its traveler; with `staff`, also for the host and admins. */
const load = ({ staff }) => [
  requireUser,
  async (req, res, next) => {
    const booking = await Booking.findById(req.params.id).populate(PEOPLE_AND_PLACE);
    if (!booking) throw createError(404, "Booking not found.");
    const own = booking.user?._id.equals(req.user._id);
    const isStaff = req.user.isAdmin || booking.hotel.owner.equals(req.user._id);
    if (!own && !(staff && isStaff)) throw createError(403, "This booking belongs to someone else.");
    req.booking = booking;
    next();
  },
];

/** Answers with the booking and emails the traveler without making anyone wait for it. */
async function respond(res, status, kind, booking) {
  await booking.populate(PEOPLE_AND_PLACE);
  if (booking.user) sendBooking(kind, booking);
  res.status(status).json(booking);
}

router.post("/", requireVerified, body(schemas.booking), async (req, res) =>
  respond(res, 201, "confirmed", await createBooking(req.user, req.valid))
);

router.get("/mine", requireUser, async (req, res) =>
  res.json(await Booking.find({ user: req.user._id }).sort("checkIn").populate(PEOPLE_AND_PLACE))
);

router.get("/:id", load({ staff: true }), (req, res) => res.json(req.booking));

router.patch("/:id/dates", load({ staff: false }), body(schemas.newDates), async (req, res) =>
  respond(res, 200, "changed", await changeDates(req.booking, req.valid.checkIn, req.valid.checkOut))
);

router.post("/:id/cancel", load({ staff: true }), async (req, res) =>
  respond(res, 200, "cancelled", await cancelBooking(req.booking))
);

router.post("/:id/review", load({ staff: false }), body(schemas.review), async (req, res) => {
  const { booking } = req;
  if (booking.status !== "confirmed" || booking.checkOut > today())
    throw createError(409, "You can review a stay after you check out.");
  if (booking.reviewed) throw createError(409, "You already reviewed this stay.");
  const review = await Review.create({
    ...req.valid,
    booking: booking._id,
    hotel: booking.hotel._id,
    user: req.user._id,
  });
  await Booking.updateOne({ _id: booking._id }, { reviewed: true });
  await updateRating(booking.hotel._id);
  res.status(201).json(review);
});

export default router;
