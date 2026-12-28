import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import request from "supertest";
import { app, bookingFor, day, makeHotel, signIn, useDatabase } from "./helpers.js";
import Booking from "../models/Booking.js";
import Chat from "../models/Chat.js";
import Night from "../models/Night.js";
import { pretendClaude } from "../scripts/pretend-claude.js";
import { setClient } from "../services/advisor.js";

useDatabase();
afterEach(() => setClient(undefined));

/** Sends a message and returns what the pane receives. */
async function ask(agent, text, page) {
  const res = await agent.post("/api/advisor").send({ text, page }).buffer(true)
    .parse((r, done) => { let all = ""; r.on("data", (c) => (all += c)); r.on("end", () => done(null, all)); }).expect(200);
  return res.body.trim().split("\n").map((line) => JSON.parse(line));
}
const of = (events, type) => events.find((e) => e.type === type);
const pretend = () => pretendClaude({ delay: 0 });

/** A client that plays these replies in order and keeps every request. */
function scripted(...replies) {
  const requests = [];
  const stream = (params) => {
    requests.push(structuredClone(params));
    const reply = replies.shift();
    return { on() {}, finalMessage: async () => { if (reply instanceof Error) throw reply; return reply; } };
  };
  return { requests, beta: { messages: { stream } } };
}
const call = (name, input, id = "toolu_1") => ({ type: "tool_use", id, name, input });
const say = (text) => ({ stop_reason: "end_turn", content: [{ type: "thinking", thinking: "", signature: "s" }, { type: "text", text }] });

test("the advisor is off until it is configured", async () => {
  assert.equal((await request(app).get("/api/auth/me")).body.advisor, false);
  await request(app).post("/api/advisor").send({ text: "hello" }).expect(404);
  setClient(pretend());
  assert.equal((await request(app).get("/api/auth/me")).body.advisor, true);
  await request(app).post("/api/advisor").send({ text: " " }).expect(400);
});

test("from a question to a booking, which only the traveler can make", async () => {
  setClient(pretend());
  const [host, guest] = [await signIn("host"), await signIn("guest")];
  const { hotel, room } = await makeHotel(host.user);
  await makeHotel(host.user, { name: "Hidden Hotel", status: "pending" });

  const found = await ask(guest, "Somewhere by the sea in Cox's Bazar");
  assert.deepEqual(of(found, "stays").stays.map((s) => s.name), ["Test Hotel"]);
  assert.equal(found.at(-1).type, "done");

  const offer = of(await ask(guest, `Book Test Hotel, ${day(5)} to ${day(8)}, 2 guests`), "proposal");
  assert.equal(offer.total, 3000);
  assert.equal(await Booking.countDocuments(), 0);
  assert.equal(await Night.countDocuments(), 0);

  const before = (await guest.get("/api/advisor")).body.items;
  assert.deepEqual(before.map((i) => i.type), ["text", "stays", "text", "text", "proposal", "text"]);
  assert.equal(before[4].booked, undefined);
  const { body } = await guest.post("/api/bookings").send(bookingFor(hotel, room, { guests: 2 })).expect(201);
  assert.equal((await guest.get("/api/advisor")).body.items[4].booked, body._id);
});

test("a chat belongs to one visitor, and trips to their owner", async () => {
  setClient(pretend());
  const [host, guest, other] = [await signIn("host"), await signIn("guest"), await signIn("other")];
  const { hotel, room } = await makeHotel(host.user);
  const contact = { name: "Private Name", phone: "+880 1711 111111" };
  await guest.post("/api/bookings").send(bookingFor(hotel, room, { contact })).expect(201);

  assert.equal(of(await ask(guest, "Show my trips"), "trips").trips.length, 1);
  assert.equal(of(await ask(other, "Show my trips"), "trips"), undefined);
  assert.match((await ask(request.agent(app), "Show my trips")).filter((e) => e.type === "delta").map((e) => e.text).join(""), /not signed in/);
  // What is sent to Claude leaves out who the booking is for.
  assert.doesNotMatch((await Chat.find()).flatMap((c) => c.messages).join(""), /Private Name|1711/);

  await guest.post("/api/auth/logout").expect(200);
  assert.deepEqual((await guest.get("/api/advisor")).body.items, []);
});

test("Claude gets the same history back, and wrong tool input is explained instead of run", async () => {
  const guest = await signIn("guest");
  const { hotel, room } = await makeHotel(guest.user);
  const wrong = { hotel: hotel.id, checkIn: day(5), checkOut: day(6), guests: 9, rooms: [{ room: room.id, quantity: 1 }] };
  const claude = scripted(
    { stop_reason: "tool_use", content: [call("my_trips", {}), call("propose_booking", wrong, "toolu_2"), call("propose_booking", { hotel: { $ne: 1 } }, "toolu_3"), call("drop_tables", {}, "toolu_4")] },
    say("One."),
    say("Two.")
  );
  setClient(claude);
  assert.equal(of(await ask(guest, "first", "/hotels/abc"), "proposal"), undefined);
  await ask(guest, "second");

  const [, one, two] = claude.requests;
  assert.deepEqual(one.messages[2].content.map((r) => r.is_error), [false, true, true, true]);
  assert.match(one.messages[2].content[1].content, /sleep 2/);
  assert.match(one.messages[0].content[0].text, /signed in.*\/hotels\/abc/);
  assert.equal(JSON.stringify(two.messages.slice(0, 3)), JSON.stringify(one.messages));
  assert.equal(JSON.stringify([two.system, two.tools]), JSON.stringify([one.system, one.tools]));
  assert.equal(two.messages.length, 5);
});

test("an answer that breaks off is not remembered", async () => {
  const visitor = request.agent(app);
  const cut = { stop_reason: "max_tokens", content: [call("my_trips", {})] };
  const refused = { stop_reason: "refusal", content: [] };
  setClient(scripted(new Error("no connection"), cut, refused, say("Hello.")));
  assert.equal((await ask(visitor, "one")).at(-1).type, "error");
  assert.equal((await ask(visitor, "two")).at(-1).type, "error");
  assert.match(of(await ask(visitor, "three"), "text").text, /can't help/);
  await ask(visitor, "four");
  assert.deepEqual((await visitor.get("/api/advisor")).body.items.map((i) => i.text), ["four", "Hello."]);
  await visitor.delete("/api/advisor").expect(200);
  assert.equal(await Chat.countDocuments(), 0);
});
