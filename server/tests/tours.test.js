// Product tour state: POST /api/account/tours. In-memory database only.
const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { request, registerUser, googleCredential } = require("./helpers/api");

const app = require("../src/app");
const User = require("../src/models/User");

describe("product tours", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("a new account has seen no tours and has not opted out", async () => {
    const { agent } = await registerUser(app, "Tina");
    const me = await agent.get("/api/auth/me");
    assert.deepEqual(me.body.user.toursSeen, []);
    assert.equal(me.body.user.toursOptOut, false);
  });

  it("an account from before tours existed reads as 'nothing seen' (no migration)", async () => {
    // Inserted straight into the database with none of the new fields,
    // like the real accounts that already exist.
    await User.collection.insertOne({
      googleId: "old-tour-1",
      name: "Old Timer",
      email: "oldtour@example.test",
      picture: "",
      tokenVersion: 0,
    });

    const login = await request(app)
      .post("/api/auth/google")
      .send({ credential: googleCredential({ sub: "old-tour-1", email: "oldtour@example.test", name: "Old Timer" }) });

    assert.equal(login.status, 200);
    assert.deepEqual(login.body.user.toursSeen, []);
    assert.equal(login.body.user.toursOptOut, false);
  });

  it("saves a finished tour and never stores it twice", async () => {
    const { agent } = await registerUser(app, "Sam");

    const first = await agent.post("/api/account/tours").send({ tour: "balance" });
    assert.equal(first.status, 200, JSON.stringify(first.body));
    assert.deepEqual(first.body.user.toursSeen, ["balance"]);

    await agent.post("/api/account/tours").send({ tour: "balance" });
    const second = await agent.post("/api/account/tours").send({ tour: "work" });
    assert.deepEqual(second.body.user.toursSeen, ["balance", "work"]);

    const me = await agent.get("/api/auth/me");
    assert.deepEqual(me.body.user.toursSeen, ["balance", "work"]);
  });

  it("'Skip all tours' sets the opt-out and keeps what was already seen", async () => {
    const { agent } = await registerUser(app, "Omar");
    await agent.post("/api/account/tours").send({ tour: "home" });

    const res = await agent.post("/api/account/tours").send({ all: true });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.toursOptOut, true);
    assert.deepEqual(res.body.user.toursSeen, ["home"]);
  });

  it("rejects unknown tour names and extra fields", async () => {
    const { agent } = await registerUser(app, "Zed");
    const bodies = [
      {},
      { tour: "settings" },
      { tour: "balance", toursOptOut: true },
      { tour: ["balance"] },
      { all: false },
      { all: true, tour: "home" },
      { tour: "$where" },
    ];
    for (const body of bodies) {
      const res = await agent.post("/api/account/tours").send(body);
      assert.equal(res.status, 400, JSON.stringify(body));
    }
    const me = await agent.get("/api/auth/me");
    assert.deepEqual(me.body.user.toursSeen, []);
    assert.equal(me.body.user.toursOptOut, false);
  });

  it("only changes the signed-in user's own account", async () => {
    const a = await registerUser(app, "Ann");
    const b = await registerUser(app, "Ben");

    await a.agent.post("/api/account/tours").send({ tour: "study" });
    await a.agent.post("/api/account/tours").send({ all: true });

    const meB = await b.agent.get("/api/auth/me");
    assert.deepEqual(meB.body.user.toursSeen, []);
    assert.equal(meB.body.user.toursOptOut, false);
  });

  it("requires a login", async () => {
    const res = await request(app).post("/api/account/tours").send({ tour: "home" });
    assert.equal(res.status, 401);
  });
});
