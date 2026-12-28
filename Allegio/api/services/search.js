import { DESTINATIONS } from "../constants.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import { busyUnits, freeUnits } from "./availability.js";

const plain = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** A case-insensitive "contains" match that treats the text literally. */
export const contains = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

const byRecommended = (a, b) =>
  b.featured - a.featured || b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount || a.fromPrice - b.fromPrice;
const ORDER = {
  recommended: byRecommended,
  price: (a, b) => a.fromPrice - b.fromPrice || byRecommended(a, b),
  "price-desc": (a, b) => b.fromPrice - a.fromPrice || byRecommended(a, b),
  rating: (a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount,
  distance: (a, b) => a.distance - b.distance || byRecommended(a, b),
};

// shortcut: filters and sorts in memory, move to an aggregation past a few thousand properties
export async function searchHotels(query) {
  const { ids, q, type, amenities, rating, featured, min, max, checkIn, checkOut, guests, rooms, sort, page, limit } = query;
  const filter = { status: "approved" };
  if (ids) filter._id = { $in: ids }; // only the advisor asks for stays by id
  if (type?.length) filter.type = { $in: type };
  if (amenities?.length) filter.amenities = { $all: amenities };
  if (rating) filter.ratingAvg = { $gte: rating };
  if (featured) filter.featured = true;
  if (q) {
    const wanted = plain(q);
    const cities = wanted ? DESTINATIONS.filter((d) => plain(d.name).includes(wanted)).map((d) => d.slug) : [];
    filter.$or = [{ city: { $in: cities } }, { name: contains(q) }];
  }

  const hotels = await Hotel.find(filter).select("-owner -note").lean();
  const allRooms = await Room.find({ hotel: { $in: hotels.map((h) => h._id) } }).lean();
  const busy = checkIn ? await busyUnits(allRooms.map((r) => r._id), checkIn, checkOut) : new Map();

  const roomsOf = Map.groupBy(allRooms, (room) => String(room.hotel));
  const found = hotels.flatMap((hotel) => {
    const open = (roomsOf.get(String(hotel._id)) ?? [])
      .map((room) => ({ ...room, free: freeUnits(room, busy).length }))
      .filter((room) => room.free > 0);
    // The biggest free rooms must be able to sleep the whole party.
    const sizes = open.flatMap((room) => Array(room.free).fill(room.maxPeople)).sort((a, b) => b - a);
    const sleeps = sizes.slice(0, rooms).reduce((sum, size) => sum + size, 0);
    if (sizes.length < rooms || sleeps < guests) return [];

    const fromPrice = Math.min(...open.map((room) => room.price));
    if ((min && fromPrice < min) || (max && fromPrice > max)) return [];
    return [{ ...hotel, fromPrice }];
  });

  found.sort(ORDER[sort]);
  return {
    total: found.length,
    page,
    pages: Math.ceil(found.length / limit),
    hotels: found.slice((page - 1) * limit, page * limit),
  };
}

/** How many bookable properties there are per destination and type. */
export async function countHotels() {
  const withRooms = await Room.distinct("hotel");
  const count = async (field) => {
    const rows = await Hotel.aggregate([
      { $match: { status: "approved", _id: { $in: withRooms } } },
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    ]);
    return Object.fromEntries(rows.map((row) => [row._id, row.count]));
  };
  return { cities: await count("city"), types: await count("type") };
}
