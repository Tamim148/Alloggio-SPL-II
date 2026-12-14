import express from "express";
import { LIMITS } from "../constants.js";
import { requireUser, requireVerified } from "../middlewares/auth.js";
import { receivePhotos, removePhoto, savePhotos } from "../middlewares/upload.js";
import { body, checkId, query, schemas } from "../middlewares/validate.js";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Night from "../models/Night.js";
import Review from "../models/Review.js";
import Room from "../models/Room.js";
import { busyUnits, freeUnits } from "../services/availability.js";
import { hasUpcoming } from "../services/bookings.js";
import { today } from "../services/dates.js";
import { createError } from "../services/errors.js";
import { countHotels, searchHotels } from "../services/search.js";

const router = express.Router();
router.param("id", checkId);
router.param("roomId", checkId);

const LIVE = { status: { $ne: "archived" } };
const mayManage = (user, hotel) => Boolean(user && (user.isAdmin || hotel.owner.equals(user._id)));

/** Loads the property into req.hotel; only its host and admins get past this. */
const manage = [
  requireUser,
  async (req, res, next) => {
    const hotel = await Hotel.findOne({ _id: req.params.id, ...LIVE });
    if (!hotel) throw createError(404, "Property not found.");
    if (!mayManage(req.user, hotel)) throw createError(403, "This is not your property.");
    req.hotel = hotel;
    next();
  },
];

// An edit after a rejection sends the property back for review.
const resubmit = (hotel) => {
  if (hotel.status === "rejected") hotel.set({ status: "pending", note: "" });
};

router.get("/", query(schemas.search), async (req, res) => res.json(await searchHotels(req.valid)));
router.get("/stats", async (req, res) => res.json(await countHotels()));
router.get("/mine", requireUser, async (req, res) =>
  res.json(await Hotel.find({ owner: req.user._id, ...LIVE }).sort("-createdAt"))
);

router.post("/", requireVerified, body(schemas.hotel), async (req, res) =>
  res.status(201).json(await Hotel.create({ ...req.valid, owner: req.user._id }))
);

router.get("/:id", query(schemas.dates), async (req, res) => {
  const hotel = await Hotel.findOne({ _id: req.params.id, ...LIVE }).lean();
  const canManage = Boolean(hotel) && mayManage(req.user, hotel);
  if (!hotel || (hotel.status !== "approved" && !canManage)) throw createError(404, "Property not found.");

  const rooms = await Room.find({ hotel: hotel._id }).sort("price").lean();
  const { checkIn, checkOut } = req.valid;
  const busy = checkIn ? await busyUnits(rooms.map((room) => room._id), checkIn, checkOut) : new Map();
  const { owner, note, ...details } = hotel;
  res.json({
    hotel: canManage ? hotel : details,
    canManage,
    rooms: rooms.map((room) => {
      const { roomNumbers, ...rest } = room;
      return { ...rest, available: freeUnits(room, busy).length, ...(canManage && { roomNumbers }) };
    }),
  });
});

router.patch("/:id", manage, body(schemas.hotel), async (req, res) => {
  req.hotel.set(req.valid);
  resubmit(req.hotel);
  res.json(await req.hotel.save());
});

router.delete("/:id", manage, async (req, res) => {
  if (await hasUpcoming({ hotel: req.hotel._id }))
    throw createError(409, "Guests are still due at this property. Cancel their bookings first.");
  await req.hotel.set({ status: "archived", featured: false }).save();
  res.json({ ok: true });
});

router.post("/:id/photos", manage, receivePhotos, async (req, res) => {
  if (!req.files?.length) throw createError(400, "Choose at least one photo.");
  if (req.hotel.photos.length + req.files.length > LIMITS.maxPhotos)
    throw createError(400, `A property can have up to ${LIMITS.maxPhotos} photos.`);
  req.hotel.photos.push(...(await savePhotos(req.files)));
  resubmit(req.hotel);
  res.status(201).json(await req.hotel.save());
});

router.delete("/:id/photos", manage, body(schemas.photo), async (req, res) => {
  const { photo } = req.valid;
  if (!req.hotel.photos.includes(photo)) throw createError(404, "Photo not found.");
  if (req.hotel.status === "approved" && req.hotel.photos.length === 1)
    throw createError(409, "A live property needs at least one photo. Add another first.");
  req.hotel.photos.pull(photo);
  await req.hotel.save();
  await removePhoto(photo);
  res.json(req.hotel);
});

router.post("/:id/rooms", manage, body(schemas.room), async (req, res) => {
  const room = await Room.create({ ...req.valid, hotel: req.hotel._id });
  resubmit(req.hotel);
  await req.hotel.save();
  res.status(201).json(room);
});

/** Refuses when a guest is already booked into one of these room numbers. */
async function assertUnitsFree(room, units) {
  const held = await Night.findOne({ room: room._id, unit: { $in: units }, date: { $gte: today() } });
  if (held) throw createError(409, `Room ${held.unit} has upcoming guests, so it cannot be removed yet.`);
}

async function findRoom(req) {
  const room = await Room.findOne({ _id: req.params.roomId, hotel: req.hotel._id });
  if (!room) throw createError(404, "Room not found.");
  return room;
}

router.patch("/:id/rooms/:roomId", manage, body(schemas.room), async (req, res) => {
  const room = await findRoom(req);
  await assertUnitsFree(room, room.roomNumbers.filter((unit) => !req.valid.roomNumbers.includes(unit)));
  res.json(await room.set(req.valid).save());
});

router.delete("/:id/rooms/:roomId", manage, async (req, res) => {
  const room = await findRoom(req);
  await assertUnitsFree(room, room.roomNumbers);
  await room.deleteOne();
  res.json({ ok: true });
});

router.get("/:id/bookings", manage, async (req, res) =>
  // shortcut: newest 200 only, add paging when a property outgrows that
  res.json(await Booking.find({ hotel: req.hotel._id }).sort("-checkIn").limit(200).populate("user", "username email"))
);

router.get("/:id/reviews", async (req, res) =>
  // shortcut: newest 50 only, add paging when properties collect more
  res.json(
    await Review.find({ hotel: req.params.id }).sort("-createdAt").limit(50).select("-booking").populate("user", "username")
  )
);

export default router;
