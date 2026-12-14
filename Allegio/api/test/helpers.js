process.env.NODE_ENV = "test";
import { after, before, beforeEach } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import User from "../models/User.js";
import { addDays, today } from "../services/dates.js";
import { outbox } from "../services/email.js";

export { app, outbox };
export const PASSWORD = "correct horse";
export const day = (n) => addDays(today(), n);

export function useDatabase() {
  let mongo;
  before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });
  beforeEach(async () => {
    outbox.length = 0;
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
  });
  after(async () => {
    await mongoose.disconnect();
    await mongo.stop();
  });
}

/** A signed-in browser. `agent.user` is the account. */
export async function signIn(username, { verified = true, isAdmin = false } = {}) {
  const agent = request.agent(app);
  const res = await agent
    .post("/api/auth/register")
    .send({ username, email: `${username}@example.com`, password: PASSWORD })
    .expect(201);
  await User.updateOne({ _id: res.body.user._id }, { verified, isAdmin });
  agent.user = res.body.user;
  return agent;
}

export const HOTEL = {
  name: "Test Hotel",
  type: "hotel",
  city: "coxs-bazar",
  address: "1 Beach Road",
  distance: 1,
  desc: "A test hotel with a description that is long enough.",
  amenities: ["wifi"],
};

export async function makeHotel(owner, { roomNumbers = ["1"], price = 1000, maxPeople = 2, ...fields } = {}) {
  const hotel = await Hotel.create({ ...HOTEL, status: "approved", photos: ["/images/a.jpg"], owner: owner._id, ...fields });
  const room = await Room.create({ hotel: hotel._id, title: "Double", price, maxPeople, roomNumbers });
  return { hotel, room };
}

export const bookingFor = (hotel, room, fields = {}) => {
  const { quantity = 1, checkIn = day(5), checkOut = day(8), ...rest } = fields;
  const nights = (Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000;
  return {
    hotel: hotel.id,
    rooms: [{ room: room.id, quantity }],
    checkIn,
    checkOut,
    guests: 1,
    expectedTotal: room.price * quantity * nights,
    contact: { name: "Test Guest", phone: "+880 1700 000000" },
    ...rest,
  };
};
