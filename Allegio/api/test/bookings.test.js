import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingFor, day, makeHotel, outbox, signIn, useDatabase } from "./helpers.js";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Night from "../models/Night.js";
import { addDays, countNights, listNights } from "../services/dates.js";

useDatabase();

test("dates: nights, month ends and leap years", () => {
  assert.deepEqual(listNights("2028-02-28", "2028-03-01"), ["2028-02-28", "2028-02-29"]);
  assert.equal(countNights("2026-12-30", "2027-01-02"), 3);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("a booking confirms, emails and holds only its nights", async () => {
  const [host, guest, other] = [await signIn("host"), await signIn("guest"), await signIn("other")];
  const { hotel, room } = await makeHotel(host.user);
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room)).expect(201);
  assert.equal(body.total, 3000);
  assert.match(outbox.at(-1).subject, /Booking confirmed/);

  await other.post("/api/bookings").send(bookingFor(hotel, room, { checkIn: day(7), checkOut: day(9) })).expect(409);
  // Arriving on the day someone leaves is fine.
  await other.post("/api/bookings").send(bookingFor(hotel, room, { checkIn: day(8), checkOut: day(9) })).expect(201);
  await other.post("/api/bookings").send(bookingFor(hotel, room, { checkIn: day(4), checkOut: day(5) })).expect(201);
});

test("ten people racing for three rooms: exactly three win, no room is sold twice", async () => {
  const [host, guest] = [await signIn("host"), await signIn("guest")];
  const { hotel, room } = await makeHotel(host.user, { roomNumbers: ["1", "2", "3"] });
  const results = await Promise.all(
    Array.from({ length: 10 }, () => guest.post("/api/bookings").send(bookingFor(hotel, room)))
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 201, 201, ...Array(7).fill(409)]);
  const units = (await Booking.find()).map((b) => b.rooms[0].unit).sort();
  assert.deepEqual(units, ["1", "2", "3"]);
  assert.equal(await Night.countDocuments(), 9);
});

test("the server decides the price, capacity, dates and who may book", async () => {
  const [host, guest, unverified] = [await signIn("host"), await signIn("guest"), await signIn("new", { verified: false })];
  const { hotel, room } = await makeHotel(host.user);
  const post = (fields, agent = guest) => agent.post("/api/bookings").send(bookingFor(hotel, room, fields));

  await post({ expectedTotal: 1 }).expect(409);
  await post({ guests: 3 }).expect(400);
  await post({ checkIn: day(-1), checkOut: day(1) }).expect(400);
  await post({ checkIn: day(5), checkOut: day(5) }).expect(400);
  await post({ checkIn: day(5), checkOut: day(40) }).expect(400);
  await post({ checkIn: "2027-02-30", checkOut: "2027-03-02" }).expect(400);
  await post({ quantity: 2 }).expect(409);
  await post({}, unverified).expect(403);
  await Hotel.updateOne({ _id: hotel._id }, { status: "pending" });
  await post({}).expect(404);
  assert.equal(await Night.countDocuments(), 0);
});

test("cancelling frees the room, once, and only for the right people", async () => {
  const [host, guest, other] = [await signIn("host"), await signIn("guest"), await signIn("other")];
  const { hotel, room } = await makeHotel(host.user);
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room)).expect(201);

  await other.get(`/api/bookings/${body._id}`).expect(403);
  await other.post(`/api/bookings/${body._id}/cancel`).expect(403);
  await host.get(`/api/bookings/${body._id}`).expect(200);
  await guest.post(`/api/bookings/${body._id}/cancel`).expect(200);
  await guest.post(`/api/bookings/${body._id}/cancel`).expect(409);
  await other.post("/api/bookings").send(bookingFor(hotel, room)).expect(201);
});

test("a stay that has started cannot be cancelled or moved", async () => {
  const [host, guest] = [await signIn("host"), await signIn("guest")];
  const { hotel, room } = await makeHotel(host.user);
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room, { checkIn: day(0), checkOut: day(2) })).expect(201);
  await guest.post(`/api/bookings/${body._id}/cancel`).expect(409);
  await guest.patch(`/api/bookings/${body._id}/dates`).send({ checkIn: day(3), checkOut: day(4) }).expect(409);
});

test("changing dates: overlap is fine, old nights are freed, a clash leaves the booking alone", async () => {
  const [host, guest, other] = [await signIn("host"), await signIn("guest"), await signIn("other")];
  const { hotel, room } = await makeHotel(host.user);
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room)).expect(201); // nights 5 6 7
  const move = (checkIn, checkOut, agent = guest) =>
    agent.patch(`/api/bookings/${body._id}/dates`).send({ checkIn, checkOut });
  const held = async () => (await Night.find({ booking: body._id }).sort("date")).map((n) => n.date);

  const moved = await move(day(6), day(10)).expect(200);
  assert.equal(moved.body.total, 4000);
  assert.deepEqual(await held(), [day(6), day(7), day(8), day(9)]);

  await other.post("/api/bookings").send(bookingFor(hotel, room, { checkIn: day(12), checkOut: day(14) })).expect(201);
  await move(day(10), day(13)).expect(409);
  assert.deepEqual(await held(), [day(6), day(7), day(8), day(9)]);
  await move(day(6), day(7), other).expect(403);
  await move(day(6), day(7)).expect(200);
  assert.deepEqual(await held(), [day(6)]);
});

test("changing dates with two rooms can swap to another free room number", async () => {
  const [host, guest, other] = [await signIn("host"), await signIn("guest"), await signIn("other")];
  const { hotel, room } = await makeHotel(host.user, { roomNumbers: ["1", "2", "3"] });
  const first = await other.post("/api/bookings").send(bookingFor(hotel, room, { checkIn: day(20), checkOut: day(22) })).expect(201);
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room, { quantity: 2 })).expect(201);
  const moved = await guest.patch(`/api/bookings/${body._id}/dates`).send({ checkIn: day(20), checkOut: day(22) }).expect(200);
  const units = moved.body.rooms.map((r) => r.unit);
  assert.equal(new Set([...units, first.body.rooms[0].unit]).size, 3);
  assert.equal(await Night.countDocuments({ booking: body._id }), 4);
});

test("reviews: after check-out, once, and the average follows", async () => {
  const [host, guest, admin] = [await signIn("host"), await signIn("guest"), await signIn("boss", { isAdmin: true })];
  const { hotel, room } = await makeHotel(host.user);
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room)).expect(201);
  const review = (rating) => guest.post(`/api/bookings/${body._id}/review`).send({ rating, comment: "Good" });

  await review(5).expect(409);
  await Booking.updateOne({ _id: body._id }, { checkIn: day(-5), checkOut: day(-2) });
  await review(6).expect(400);
  const { body: saved } = await review(4).expect(201);
  await review(1).expect(409);
  assert.equal((await Hotel.findById(hotel._id)).ratingAvg, 4);

  await guest.delete(`/api/admin/reviews/${saved._id}`).expect(403);
  await admin.delete(`/api/admin/reviews/${saved._id}`).expect(200);
  assert.equal((await Hotel.findById(hotel._id)).ratingCount, 0);
});
