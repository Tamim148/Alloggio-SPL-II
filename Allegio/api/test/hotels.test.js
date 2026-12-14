import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import request from "supertest";
import { HOTEL, app, bookingFor, day, makeHotel, outbox, signIn, useDatabase } from "./helpers.js";
import { UPLOAD_DIR } from "../middlewares/upload.js";
import Hotel from "../models/Hotel.js";
import { addSampleData } from "../scripts/sample-data.js";

useDatabase();

const ROOM = { title: "Double", price: 1000, maxPeople: 2, roomNumbers: ["1", "2"] };
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const search = async (params) => (await request(app).get("/api/hotels").query(params).expect(200)).body;
const names = async (params) => (await search(params)).hotels.map((h) => h.name);

test("a listing goes from draft to live only through an admin", async () => {
  const [host, admin] = [await signIn("host"), await signIn("boss", { isAdmin: true })];
  const { body: hotel } = await host.post("/api/hotels").send({ ...HOTEL, status: "approved", featured: true }).expect(201);
  assert.deepEqual([hotel.status, hotel.featured], ["pending", false]);
  const url = `/api/hotels/${hotel._id}`;
  await request(app).get(url).expect(404);
  await host.get(url).expect(200);

  await admin.patch(`/api/admin/hotels/${hotel._id}`).send({ status: "approved" }).expect(409); // no room or photo yet
  await host.post(`${url}/rooms`).send(ROOM).expect(201);
  const { body: withPhoto } = await host.post(`${url}/photos`).attach("photos", PNG, "a.png").expect(201);
  const file = path.join(UPLOAD_DIR, path.basename(withPhoto.photos[0]));
  assert.ok(existsSync(file));
  await host.patch(`/api/admin/hotels/${hotel._id}`).send({ status: "approved" }).expect(403);

  await admin.patch(`/api/admin/hotels/${hotel._id}`).send({ status: "rejected" }).expect(400); // needs a reason
  await admin.patch(`/api/admin/hotels/${hotel._id}`).send({ status: "rejected", note: "Wrong address" }).expect(200);
  assert.match(outbox.at(-1).text, /Wrong address/);
  const { body: edited } = await host.patch(url).send({ ...HOTEL, address: "2 Beach Road" }).expect(200);
  assert.equal(edited.status, "pending");
  await admin.patch(`/api/admin/hotels/${hotel._id}`).send({ status: "approved", featured: true }).expect(200);

  const seen = await request(app).get(url).expect(200);
  assert.equal(seen.body.rooms[0].available, 2);
  assert.equal(seen.body.rooms[0].roomNumbers, undefined);
  assert.equal(seen.body.hotel.owner, undefined);

  await host.delete(`${url}/photos`).send({ photo: withPhoto.photos[0] }).expect(409); // last photo of a live property
  await Hotel.updateOne({ _id: hotel._id }, { status: "pending" });
  await host.delete(`${url}/photos`).send({ photo: withPhoto.photos[0] }).expect(200);
  assert.ok(!existsSync(file));
});

test("only the host and admins can change a property", async () => {
  const [host, other, unverified] = [await signIn("host"), await signIn("other"), await signIn("new", { verified: false })];
  const { hotel, room } = await makeHotel(host.user);
  const url = `/api/hotels/${hotel.id}`;
  for (const [agent, status] of [[other, 403], [request(app), 401]]) {
    await agent.patch(url).send(HOTEL).expect(status);
    await agent.delete(url).expect(status);
    await agent.post(`${url}/photos`).attach("photos", PNG, "a.png").expect(status);
    await agent.post(`${url}/rooms`).send(ROOM).expect(status);
    await agent.patch(`${url}/rooms/${room.id}`).send(ROOM).expect(status);
    await agent.delete(`${url}/rooms/${room.id}`).expect(status);
    await agent.get(`${url}/bookings`).expect(status);
    for (const list of ["hotels", "users", "bookings"]) await agent.get(`/api/admin/${list}`).expect(status);
  }
  await unverified.post("/api/hotels").send(HOTEL).expect(403);

  // A host cannot reach another host's room through their own property.
  const mine = await makeHotel(other.user);
  await other.delete(`/api/hotels/${mine.hotel.id}/rooms/${room.id}`).expect(404);
});

test("uploads are judged by content, not by name", async () => {
  const host = await signIn("host");
  const { hotel } = await makeHotel(host.user);
  const send = (data, name) => host.post(`/api/hotels/${hotel.id}/photos`).attach("photos", data, name);
  await send(Buffer.from("<script>alert(1)</script>"), "a.png").expect(400);
  await send(Buffer.alloc(5 * 1024 * 1024 + 1), "big.png").expect(400);
});

test("rooms and properties with guests due cannot be removed", async () => {
  const [host, guest, admin] = [await signIn("host"), await signIn("guest"), await signIn("boss", { isAdmin: true })];
  const { hotel, room } = await makeHotel(host.user, { roomNumbers: ["1", "2"] });
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room)).expect(201);
  const [held, free] = body.rooms[0].unit === "1" ? ["1", "2"] : ["2", "1"];
  const roomUrl = `/api/hotels/${hotel.id}/rooms/${room.id}`;

  await host.patch(roomUrl).send({ ...ROOM, roomNumbers: [free] }).expect(409);
  await host.patch(roomUrl).send({ ...ROOM, roomNumbers: [held] }).expect(200);
  await host.delete(roomUrl).expect(409);
  await host.delete(`/api/hotels/${hotel.id}`).expect(409);
  await admin.delete(`/api/admin/users/${guest.user._id}`).expect(409);
  await admin.delete(`/api/admin/users/${host.user._id}`).expect(409);
  await admin.delete(`/api/admin/users/${admin.user._id}`).expect(409);

  await host.post(`/api/bookings/${body._id}/cancel`).expect(200);
  await host.delete(`/api/hotels/${hotel.id}`).expect(200);
  // The guest still sees where the cancelled stay was.
  assert.equal((await guest.get("/api/bookings/mine")).body[0].hotel.name, HOTEL.name);
});

test("search: text, filters, sort and paging", async () => {
  const host = await signIn("host");
  await makeHotel(host.user, { name: "Cheap Inn", price: 500, distance: 5, ratingAvg: 3 });
  await makeHotel(host.user, { name: "Grand (Beach)", price: 3000, distance: 1, ratingAvg: 5, amenities: ["wifi", "pool"] });
  await makeHotel(host.user, { name: "Tea Villa", type: "villa", city: "sreemangal", price: 2000, distance: 2, ratingAvg: 4 });
  await makeHotel(host.user, { name: "Hidden", status: "pending" });

  assert.deepEqual(await names({ q: "coxs bazar", sort: "price" }), ["Cheap Inn", "Grand (Beach)"]);
  assert.deepEqual(await names({ q: "grand (" }), ["Grand (Beach)"]);
  assert.deepEqual(await names({ q: "..." }), []);
  assert.deepEqual(await names({ min: 500, max: 2000, sort: "price-desc" }), ["Tea Villa", "Cheap Inn"]);
  assert.deepEqual(await names({ amenities: ["wifi", "pool"] }), ["Grand (Beach)"]);
  assert.deepEqual(await names({ type: "villa" }), ["Tea Villa"]);
  assert.deepEqual(await names({ rating: 4, sort: "distance" }), ["Grand (Beach)", "Tea Villa"]);
  const page = await search({ sort: "price", limit: 2, page: 2 });
  assert.deepEqual([page.total, page.pages, page.hotels.length], [3, 2, 1]);
  assert.equal((await search("city[$ne]=x")).total, 3); // an operator is just an unknown name, and ignored
  await request(app).get("/api/hotels?city=dhaka&city=sylhet").expect(400);

  const stats = (await request(app).get("/api/hotels/stats").expect(200)).body;
  assert.deepEqual(stats, { cities: { "coxs-bazar": 2, sreemangal: 1 }, types: { hotel: 2, villa: 1 } });
});

test("search hides properties that are full or too small", async () => {
  const [host, guest] = [await signIn("host"), await signIn("guest")];
  const { hotel, room } = await makeHotel(host.user, { roomNumbers: ["1", "2"] });
  await guest.post("/api/bookings").send(bookingFor(hotel, room)).expect(201);
  const stay = { checkIn: day(5), checkOut: day(6) };
  const count = async (params) => (await search(params)).total;

  assert.equal(await count({ ...stay, rooms: 1, guests: 2 }), 1);
  assert.equal(await count({ ...stay, rooms: 1, guests: 3 }), 0);
  assert.equal(await count({ ...stay, rooms: 2, guests: 2 }), 0);
  assert.equal(await count({ checkIn: day(8), checkOut: day(9), rooms: 2, guests: 4 }), 1);
  const seen = await request(app).get(`/api/hotels/${hotel.id}`).query(stay).expect(200);
  assert.equal(seen.body.rooms[0].available, 1);
});

test("bad ids and unknown routes answer 404, and errors stay private", async () => {
  await request(app).get("/api/hotels/not-an-id").expect(404);
  await request(app).get("/api/nothing").expect(404);
  const res = await request(app).post("/api/auth/login").set("content-type", "application/json").send("{bad").expect(400);
  assert.deepEqual(Object.keys(res.body), ["message"]);
});

test("the sample data loads", async () => {
  await addSampleData("sample password");
  const { total } = await search({});
  assert.ok(total >= 12);
});
