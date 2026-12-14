// Invented properties, people and reviews for trying the site. None of them are real.
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Review from "../models/Review.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import { createBooking } from "../services/bookings.js";
import { addDays, countNights, today } from "../services/dates.js";
import { updateRating } from "../services/reviews.js";

const image = (name) => `/images/${name}.jpg`;
const numbers = (from, count) => Array.from({ length: count }, (_, i) => String(from + i));
const room = (title, price, maxPeople, roomNumbers, desc) => ({ title, price, maxPeople, roomNumbers, desc });

const HOTELS = [
  {
    name: "Jhau Bon Beach Hotel", type: "hotel", city: "coxs-bazar", address: "12 Marine Drive, Kolatoli", distance: 0.6, featured: true,
    photos: ["coxs-bazar-1", "room-2", "lounge-1", "coxs-bazar-3"],
    amenities: ["wifi", "ac", "breakfast", "parking", "pool", "restaurant", "generator", "prayer"],
    desc: "Six floors behind a belt of jhau trees, four minutes on foot from the sand. Sea-facing rooms catch the sunset, and the ground-floor restaurant grills the day's catch until eleven.",
    rooms: [
      room("Standard double", 4200, 2, numbers(201, 6), "One queen bed, garden side, 22 m²."),
      room("Sea-view deluxe", 6800, 3, numbers(401, 4), "One king bed and a daybed, balcony facing the beach, 30 m²."),
      room("Family suite", 9800, 5, numbers(501, 2), "Two bedrooms and a sitting area, 52 m²."),
    ],
    reviews: [[5, "Woke up to the sea every morning. Staff arranged a late breakfast after our sunrise walk."], [4, "Clean rooms and a short walk to the beach. The lift is slow."]],
  },
  {
    name: "Laboni Courtyard", type: "apartment", city: "coxs-bazar", address: "Lane 3, Laboni Point", distance: 0.9,
    photos: ["room-1", "room-3", "coxs-bazar-3"], amenities: ["wifi", "ac", "family", "generator"],
    desc: "Self-catering flats around a quiet courtyard near Laboni Point. Each has a small kitchen, a washing machine and fast Wi-Fi, so it suits longer stays.",
    rooms: [room("One-bedroom flat", 3600, 3, ["A1", "A2", "A3"], "Double bed, sofa bed and kitchen."), room("Two-bedroom flat", 5900, 5, ["B1", "B2"], "Two bedrooms, kitchen and dining table.")],
    reviews: [[4, "Cooking our own breakfast saved money. Bring your own tea."]],
  },
  {
    name: "Narikel Cottages", type: "cottage", city: "saint-martin", address: "West Beach, Saint Martin's Island", distance: 1.4, featured: true,
    photos: ["cottage-1", "saint-martin-2", "saint-martin-1"], amenities: ["breakfast", "restaurant", "family"],
    desc: "Timber cottages under coconut palms, a few steps from the western beach. Solar power runs in the evening and the kitchen cooks whatever the boats bring in.",
    rooms: [room("Palm cottage", 5200, 2, numbers(1, 5), "Double bed, veranda with hammock."), room("Family cottage", 7900, 4, numbers(11, 2), "Two double beds and a wide veranda.")],
    reviews: [[5, "No traffic, no noise, just the tide. The fish curry is worth the boat ride."], [5, "Perfect three days."], [4, "Power is limited, which they tell you honestly."]],
  },
  {
    name: "Chera Dwip View Inn", type: "hotel", city: "saint-martin", address: "Jetty Road, Saint Martin's Island", distance: 0.3,
    photos: ["saint-martin-1", "room-4"], amenities: ["ac", "restaurant"],
    desc: "A simple inn two minutes from the jetty, handy for the early boat to Chera Dwip. Rooms are plain and tidy with a fan and evening air conditioning.",
    rooms: [room("Twin room", 2800, 2, numbers(101, 6), "Two single beds."), room("Triple room", 3500, 3, numbers(201, 3), "Three single beds.")],
    reviews: [[3, "Fine for one night before the boat."]],
  },
  {
    name: "Ratargul River Lodge", type: "resort", city: "sylhet", address: "Gowainghat Road, Sylhet", distance: 18, featured: true,
    photos: ["sylhet-2", "room-1", "sylhet-1"], amenities: ["wifi", "ac", "breakfast", "parking", "restaurant", "family", "prayer"],
    desc: "A green, quiet lodge on the road to Ratargul swamp forest. The front desk arranges wooden boats at dawn, before the day visitors arrive.",
    rooms: [room("Garden room", 5400, 2, numbers(1, 8), "King bed and a private terrace."), room("Family garden room", 7600, 4, numbers(21, 4), "King bed and two singles.")],
    reviews: [[5, "The dawn boat through the flooded trees was the best hour of our trip."], [4, "Lovely place, far from the city, so plan your meals."]],
  },
  {
    name: "Zindabazar Central", type: "hotel", city: "sylhet", address: "Zindabazar Point, Sylhet", distance: 0.2,
    photos: ["room-3", "lounge-1"], amenities: ["wifi", "ac", "parking", "generator", "accessible", "prayer"],
    desc: "A practical city hotel above the Zindabazar shops, ten minutes from the shrine. Good for one night between trips, with a lift and step-free rooms.",
    rooms: [room("Economy single", 1900, 1, numbers(301, 8), "One single bed."), room("Standard double", 2700, 2, numbers(401, 8), "One double bed."), room("Step-free double", 2700, 2, ["101", "102"], "Wide door and roll-in shower.")],
    reviews: [[4, "Exactly what we needed, and the step-free room really is step-free."]],
  },
  {
    name: "Two Leaves Tea Bungalow", type: "villa", city: "sreemangal", address: "Bhanugach Road, Sreemangal", distance: 4.5, featured: true,
    photos: ["sreemangal-2", "room-2", "sreemangal-1"], amenities: ["wifi", "breakfast", "parking", "restaurant", "family"],
    desc: "A planter's bungalow set among the tea rows. Mornings start with a tasting on the veranda and a walk with a guide who grew up on the estate.",
    rooms: [room("Veranda room", 6200, 2, numbers(1, 4), "Four-poster bed and veranda."), room("Whole bungalow", 21000, 10, ["Bungalow"], "All five bedrooms, with a cook.")],
    reviews: [[5, "Seven-layer tea, mist over the garden and nobody in a hurry."], [5, "We took the whole bungalow for a family reunion."]],
  },
  {
    name: "Lawachara Forest Cottages", type: "cottage", city: "sreemangal", address: "Lawachara Road, Kamalganj", distance: 8,
    photos: ["sreemangal-1", "room-4"], amenities: ["breakfast", "parking", "family"],
    desc: "Four cottages at the edge of Lawachara forest. Gibbons call at sunrise. There is no television and the Wi-Fi only reaches the dining hall.",
    rooms: [room("Forest cottage", 3400, 3, numbers(1, 4), "Double bed and a single bed.")],
    reviews: [[4, "Heard the gibbons twice. Take a torch."]],
  },
  {
    name: "Meghdoot Hill Resort", type: "resort", city: "bandarban", address: "Chimbuk Road, Bandarban", distance: 12,
    photos: ["bandarban-2", "room-1"], amenities: ["breakfast", "parking", "restaurant", "generator", "family"],
    desc: "Hilltop rooms on the Chimbuk road, often above the clouds from July to October. Jeeps to Nilgiri leave from the gate.",
    rooms: [room("Cloud-view room", 5600, 2, numbers(1, 6), "King bed and full-width window."), room("Hill family room", 8200, 5, numbers(11, 3), "Two doubles and a single.")],
    reviews: [[5, "We were above the clouds at breakfast."], [3, "Great view, but the road up is rough."]],
  },
  {
    name: "Hanging Bridge Lake House", type: "villa", city: "rangamati", address: "Tabalchhari, Rangamati", distance: 2.2,
    photos: ["rangamati-1", "rangamati-2", "room-2"], amenities: ["wifi", "ac", "breakfast", "restaurant", "family"],
    desc: "A lake house with its own jetty on Kaptai lake, a short walk from the hanging bridge. Boats to Shuvolong waterfall can pick you up from the garden.",
    rooms: [room("Lake room", 4800, 2, numbers(1, 5), "Queen bed facing the water."), room("Lake family room", 7200, 4, numbers(11, 2), "Two queen beds.")],
    reviews: [[5, "Breakfast on the jetty every day."]],
  },
  {
    name: "Sundari Forest Retreat", type: "resort", city: "sundarbans", address: "Dhangmari, Mongla", distance: 6,
    photos: ["sundarbans-1", "cottage-1", "room-3"], amenities: ["breakfast", "restaurant", "family"],
    desc: "Wooden rooms on stilts across the river from the mangroves. Guided canal trips leave twice a day with the tide, with licensed forest guides.",
    rooms: [room("Stilt room", 4900, 2, numbers(1, 6), "Double bed and river-facing deck."), room("Stilt family room", 7400, 4, numbers(11, 2), "Two double beds.")],
    reviews: [[5, "Saw deer, kingfishers and a very large crocodile."], [4, "Bring mosquito repellent."]],
  },
  {
    name: "Sagorkonna Guest House", type: "hotel", city: "kuakata", address: "Beach Road, Kuakata", distance: 0.4,
    photos: ["kuakata-1", "room-4"], amenities: ["ac", "restaurant", "parking", "generator"],
    desc: "A family-run guest house near the zero point. From the roof you can watch both the sunrise and the sunset over the sea.",
    rooms: [room("Double room", 2200, 2, numbers(101, 6), "One double bed."), room("Four-bed room", 3800, 4, numbers(201, 3), "Two double beds.")],
    reviews: [[4, "Kind owners. Both sunrise and sunset from the roof, as promised."]],
  },
  {
    name: "Lalbagh Heritage Stay", type: "hotel", city: "dhaka", address: "Near Lalbagh Fort, Old Dhaka", distance: 3,
    photos: ["dhaka-1", "lounge-1", "room-2"], amenities: ["wifi", "ac", "breakfast", "generator", "prayer"],
    desc: "A restored townhouse in Old Dhaka, around the corner from the fort. Thick walls keep the street noise out, and the best biryani in the city is a short rickshaw ride away.",
    rooms: [room("Classic double", 5200, 2, numbers(101, 5), "Queen bed, high ceiling."), room("Heritage suite", 8600, 3, numbers(301, 2), "King bed and sitting room.")],
    reviews: [[5, "The house itself is the highlight."], [4, "Great location for walking the old town."]],
  },
];

/** Adds sample people, properties, rooms, bookings and reviews. Every sample account gets `password`. */
export async function addSampleData(password) {
  const hash = await bcrypt.hash(password, 12);
  const [admin, host, traveler, ...guests] = await User.create(
    ["admin", "host", "traveler", "Nusrat", "Imran", "Priya"].map((username) => ({
      username,
      email: `${username.toLowerCase()}@example.com`,
      password: hash,
      verified: true,
      isAdmin: username === "admin",
    })),
    { ordered: true }
  );

  for (const { rooms, reviews, photos, ...details } of HOTELS) {
    const hotel = await Hotel.create({ ...details, photos: photos.map(image), owner: host._id, status: "approved" });
    const [first] = await Room.create(rooms.map((r) => ({ ...r, hotel: hotel._id })), { ordered: true });
    for (const [i, [rating, comment]] of reviews.entries()) {
      const stay = await pastStay(guests[i], hotel, first, 20 + i * 15, true);
      await Review.create({ booking: stay._id, hotel: hotel._id, user: guests[i]._id, rating, comment });
    }
    await updateRating(hotel._id);
  }

  // Something to look at under "My trips": one stay to review and one to come.
  const [beach, , island] = await Hotel.find().sort("_id").limit(3);
  const beachRoom = await Room.findOne({ hotel: beach._id }).sort("price");
  const islandRoom = await Room.findOne({ hotel: island._id }).sort("price");
  await pastStay(traveler, beach, beachRoom, 10, false);
  await createBooking(traveler, {
    hotel: island.id,
    rooms: [{ room: islandRoom.id, quantity: 1 }],
    checkIn: addDays(today(), 14),
    checkOut: addDays(today(), 17),
    guests: 2,
    expectedTotal: islandRoom.price * 3,
    contact: { name: "Sample Traveler", phone: "+880 1700 000000" },
  });

  // And one property waiting for the admin.
  const waiting = await Hotel.create({
    owner: traveler._id, name: "Patenga Sunset Rooms", type: "hotel", city: "chattogram", address: "Patenga Beach Road", distance: 14,
    desc: "Eight new rooms near Patenga beach, with parking and a rooftop tea stall. Opened this year by a local family.",
    amenities: ["ac", "parking"], photos: [image("room-3")],
  });
  await Room.create({ hotel: waiting._id, title: "Double room", desc: "One double bed.", price: 2400, maxPeople: 2, roomNumbers: numbers(101, 8) });
  return { admin, host, traveler };
}

// Written directly, because the booking service rightly refuses dates in the past.
function pastStay(user, hotel, { _id, title, price, roomNumbers }, daysAgo, reviewed) {
  const checkOut = addDays(today(), -daysAgo);
  const checkIn = addDays(checkOut, -2);
  return Booking.create({
    code: crypto.randomBytes(4).toString("hex").toUpperCase(),
    user: user._id, hotel: hotel._id, checkIn, checkOut, guests: 1, reviewed,
    contact: { name: user.username, phone: "+880 1700 000000" },
    rooms: [{ room: _id, unit: roomNumbers[0], title, price }],
    total: price * countNights(checkIn, checkOut),
  });
}
