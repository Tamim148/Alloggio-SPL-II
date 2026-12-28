import crypto from "node:crypto";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Night from "../models/Night.js";
import Room from "../models/Room.js";
import { holdNights } from "./availability.js";
import { countNights, today } from "./dates.js";
import { createError } from "./errors.js";

// No 0/O or 1/I, so a code can be read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => Array.from({ length: 8 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("");

const priceOf = (rooms, checkIn, checkOut) =>
  rooms.reduce((sum, { price }) => sum + price, 0) * countNights(checkIn, checkOut);

/** Checks a choice of rooms and works out the total. Holds nothing and does not look at availability. */
export async function quote({ hotel: hotelId, rooms: picks, checkIn, checkOut, guests }) {
  const hotel = await Hotel.findOne({ _id: hotelId, status: "approved" }).lean();
  if (!hotel) throw createError(404, "This property is not taking bookings.");

  const rooms = await Room.find({ _id: { $in: picks.map((p) => p.room) }, hotel: hotelId });
  const lines = picks.flatMap(({ room: id, quantity }) => {
    const room = rooms.find((r) => r.id === id);
    if (!room) throw createError(409, "One of these rooms is no longer offered. Please choose again.");
    return Array.from({ length: quantity }, () => ({ room }));
  });

  const capacity = lines.reduce((sum, { room }) => sum + room.maxPeople, 0);
  if (guests > capacity)
    throw createError(400, `These rooms sleep ${capacity}. Add a room for ${guests} guests.`);

  return { hotel, lines, total: priceOf(lines.map((l) => l.room), checkIn, checkOut) };
}

export async function createBooking(user, input) {
  const { hotel, checkIn, checkOut, guests, expectedTotal, rooms, ...details } = input;
  const { lines, total } = await quote(input);
  if (total !== expectedTotal)
    throw createError(409, "The price changed while you were booking. Please check the new total.");

  const booking = new Booking({ ...details, user: user._id, hotel, checkIn, checkOut, guests, total, code: newCode() });
  const { units, undo } = await holdNights(booking._id, lines, checkIn, checkOut);
  booking.rooms = lines.map(({ room }, i) => ({ room: room._id, unit: units[i], title: room.title, price: room.price }));
  try {
    return await booking.save();
  } catch (err) {
    await undo();
    throw err;
  }
}

/** Moves a stay. The nightly prices agreed at booking time stay the same. */
export async function changeDates(booking, checkIn, checkOut) {
  if (booking.status !== "confirmed") throw createError(409, "This booking is cancelled.");
  if (booking.checkIn <= today()) throw createError(409, "Dates can only be changed before the day of check-in.");

  const rooms = await Room.find({ _id: { $in: booking.rooms.map((r) => r.room) } });
  const lines = booking.rooms.map((line) => {
    const room = rooms.find((r) => r._id.equals(line.room));
    if (!room) throw createError(409, "One of your rooms is no longer offered, so the dates cannot be changed.");
    return { room, unit: line.unit };
  });

  const { units, undo } = await holdNights(booking._id, lines, checkIn, checkOut);
  const newRooms = booking.toObject().rooms.map((line, i) => ({ ...line, unit: units[i] }));
  let updated;
  try {
    // Matching the old dates makes a simultaneous change or cancellation lose cleanly.
    updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: "confirmed", checkIn: booking.checkIn, checkOut: booking.checkOut },
      { checkIn, checkOut, rooms: newRooms, total: priceOf(newRooms, checkIn, checkOut) },
      { returnDocument: "after" }
    );
  } catch (err) {
    await undo();
    throw err;
  }
  if (!updated) {
    await undo();
    throw createError(409, "This booking was changed somewhere else. Reload the page and try again.");
  }

  await Night.deleteMany({
    booking: booking._id,
    $nor: newRooms.map(({ room, unit }) => ({ room, unit, date: { $gte: checkIn, $lt: checkOut } })),
  });
  return updated;
}

export async function cancelBooking(booking) {
  if (booking.checkIn <= today())
    throw createError(409, "The stay has already started, so it can no longer be cancelled here. Contact the property.");
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking._id, status: "confirmed" },
    { status: "cancelled" },
    { returnDocument: "after" }
  );
  if (!cancelled) throw createError(409, "This booking is already cancelled.");
  await Night.deleteMany({ booking: booking._id });
  return cancelled;
}

/** Guests who are staying now or still to come. */
export const hasUpcoming = (filter) =>
  Booking.exists({ ...filter, status: "confirmed", checkOut: { $gt: today() } });
