import mongoose from "mongoose";
import Night from "../models/Night.js";
import Room from "../models/Room.js";
import { listNights } from "./dates.js";
import { createError } from "./errors.js";

/** Room numbers already held between two dates: Map of room id -> Set of room numbers. */
export async function busyUnits(roomIds, checkIn, checkOut, exceptBooking) {
  const nights = await Night.find({
    room: { $in: roomIds },
    date: { $gte: checkIn, $lt: checkOut },
    ...(exceptBooking && { booking: { $ne: exceptBooking } }),
  }).lean();
  const busy = new Map();
  for (const { room, unit } of nights) {
    const key = String(room);
    if (!busy.has(key)) busy.set(key, new Set());
    busy.get(key).add(unit);
  }
  return busy;
}

export const freeUnits = (room, busy) =>
  room.roomNumbers.filter((unit) => !busy.get(String(room._id))?.has(unit));

/** A property's room types, cheapest first, with how many are `available` on these dates (all of them without dates). */
export async function roomsOn(hotel, checkIn, checkOut) {
  const rooms = await Room.find({ hotel }).sort("price").lean();
  const busy = checkIn ? await busyUnits(rooms.map((room) => room._id), checkIn, checkOut) : new Map();
  return rooms.map((room) => ({ ...room, available: freeUnits(room, busy).length }));
}

/**
 * Hold every night of a stay for a booking.
 * `lines` is one entry per room wanted: { room, unit? }, where unit is the number to prefer.
 * Returns the room number chosen for each line and an undo function.
 */
export async function holdNights(booking, lines, checkIn, checkOut) {
  const dates = listNights(checkIn, checkOut);
  const roomIds = [...new Set(lines.map((line) => String(line.room._id)))];

  // Someone else can take a room between our read and our insert; the unique index then
  // rejects the insert and we look again. Each retry means another booking succeeded.
  for (let attempt = 0; attempt < 10; attempt++) {
    const busy = await busyUnits(roomIds, checkIn, checkOut, booking);
    const taken = new Set();
    const units = lines.map(({ room, unit }) => {
      const free = freeUnits(room, busy).filter((u) => !taken.has(`${room._id}/${u}`));
      const pick = free.includes(unit) ? unit : free[0];
      if (pick === undefined)
        throw createError(409, `"${room.title}" is no longer available for these dates. Please choose other rooms or dates.`);
      taken.add(`${room._id}/${pick}`);
      return pick;
    });

    const own = new Set((await Night.find({ booking }).lean()).map((n) => `${n.room}/${n.unit}/${n.date}`));
    const wanted = lines
      .flatMap(({ room }, i) => dates.map((date) => ({ room: room._id, unit: units[i], date, booking })))
      .filter((n) => !own.has(`${n.room}/${n.unit}/${n.date}`))
      .map((n) => ({ _id: new mongoose.Types.ObjectId(), ...n }));
    const undo = () => Night.deleteMany({ _id: { $in: wanted.map((n) => n._id) } });

    try {
      await Night.insertMany(wanted);
      return { units, undo };
    } catch (err) {
      await undo();
      if (err.code !== 11000) throw err;
    }
  }
  throw createError(409, "These rooms are in high demand right now. Please try again.");
}
