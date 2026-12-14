import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import { PASSWORD, app, outbox, signIn, useDatabase } from "./helpers.js";
import Token from "../models/Token.js";
import User from "../models/User.js";
import { userFromGoogle } from "../routes/auth.js";

useDatabase();

const linkToken = () => outbox.at(-1).text.match(/token=([0-9a-f]+)/)[1];
const me = async (agent) => (await agent.get("/api/auth/me")).body.user;

test("register, verify by email, and the link works once", async () => {
  const agent = await signIn("rahim", { verified: false });
  const token = linkToken();
  assert.equal((await me(agent)).verified, false);
  await request(app).post("/api/auth/verify-email").send({ token: "0".repeat(64) }).expect(400);
  assert.equal((await me(agent)).verified, false);
  await request(app).post("/api/auth/verify-email").send({ token }).expect(200);
  assert.equal((await me(agent)).verified, true);
  await request(app).post("/api/auth/verify-email").send({ token }).expect(400);
});

test("sign in by username or email; password hash never leaves the server", async () => {
  await signIn("rahim");
  for (const login of ["rahim", "Rahim@Example.com"]) {
    const res = await request(app).post("/api/auth/login").send({ login, password: PASSWORD }).expect(200);
    assert.equal(res.body.user.password, undefined);
  }
  await request(app).post("/api/auth/login").send({ login: "rahim", password: "wrong" }).expect(401);
  await request(app).post("/api/auth/login").send({ login: { $ne: null }, password: PASSWORD }).expect(400);
});

test("nobody can register as admin or change their own rights", async () => {
  const body = { username: "mallory", email: "m@example.com", password: PASSWORD, isAdmin: true, verified: true };
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send(body).expect(201);
  await agent.patch("/api/auth/me").send({ username: "mallory2", isAdmin: true }).expect(200);
  const user = await User.findOne({ username: "mallory2" });
  assert.deepEqual([user.isAdmin, user.verified], [false, false]);
});

test("password reset works, signs out every device, and gives nothing away", async () => {
  const agent = await signIn("rahim");
  const unknown = await request(app).post("/api/auth/forgot-password").send({ email: "nobody@example.com" }).expect(200);
  const known = await request(app).post("/api/auth/forgot-password").send({ email: "rahim@example.com" }).expect(200);
  assert.deepEqual(unknown.body, known.body);
  while (!outbox.at(-1).subject.startsWith("Reset")) await new Promise((r) => setTimeout(r, 10));

  const token = linkToken();
  await request(app).post("/api/auth/reset-password").send({ token, password: "short" }).expect(400);
  await request(app).post("/api/auth/reset-password").send({ token, password: "brand new one" }).expect(200);
  assert.equal(await me(agent), null);
  await request(app).post("/api/auth/login").send({ login: "rahim", password: PASSWORD }).expect(401);
  await request(app).post("/api/auth/login").send({ login: "rahim", password: "brand new one" }).expect(200);
  await request(app).post("/api/auth/reset-password").send({ token, password: "another one" }).expect(400);
});

test("changing the password needs the current one and keeps only this device", async () => {
  const here = await signIn("rahim");
  const elsewhere = request.agent(app);
  await elsewhere.post("/api/auth/login").send({ login: "rahim", password: PASSWORD }).expect(200);
  await here.patch("/api/auth/me").send({ currentPassword: "wrong", newPassword: "brand new one" }).expect(400);
  await here.patch("/api/auth/me").send({ currentPassword: PASSWORD, newPassword: "brand new one" }).expect(200);
  assert.equal((await me(here)).username, "rahim");
  assert.equal(await me(elsewhere), null);
});

test("signing out and expiry both end a session", async () => {
  const agent = await signIn("rahim");
  await agent.post("/api/auth/logout").expect(200);
  assert.equal(await me(agent), null);

  const other = await signIn("karim");
  await Token.updateMany({ purpose: "session" }, { expiresAt: new Date(Date.now() - 1000) });
  assert.equal(await me(other), null);
});

test("Google sign-in removes the password of someone who squatted on the address", async () => {
  const squatter = await signIn("victim", { verified: false });
  await assert.rejects(userFromGoogle({ sub: "1", email: "victim@example.com", email_verified: false }));
  const user = await userFromGoogle({ sub: "1", email: "victim@example.com", email_verified: true, name: "Real Person" });
  assert.equal(user.verified, true);
  assert.equal(await me(squatter), null);
  await request(app).post("/api/auth/login").send({ login: "victim", password: PASSWORD }).expect(401);

  const twin = await userFromGoogle({ sub: "2", email: "two@example.com", email_verified: true, name: "victim" });
  assert.notEqual(twin.username, "victim");
});

test("Google callback refuses a wrong state", async () => {
  const res = await request(app).get("/api/auth/google/callback?state=x&code=y").expect(302);
  assert.match(res.headers.location, /error=google/);
});
