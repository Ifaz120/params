const { startTestDb, clearDb, stopTestDb, mongoose } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { request, registerUser } = require("./helpers/api");

const app = require("../src/app");

const someId = "507f1f77bcf86cd799439011";

// Every data route must refuse a request that has no valid login.
const protectedRoutes = [
  ["get", "/api/auth/me"],
  ["post", "/api/auth/logout"],
  ["get", "/api/transactions"],
  ["get", "/api/transactions/summary"],
  ["post", "/api/transactions"],
  ["delete", `/api/transactions/${someId}`],
  ["get", "/api/work-shifts"],
  ["post", "/api/work-shifts"],
  ["patch", `/api/work-shifts/${someId}`],
  ["patch", `/api/work-shifts/${someId}/complete`],
  ["patch", `/api/work-shifts/${someId}/reopen`],
  ["post", "/api/work-shifts/pay"],
  ["delete", `/api/work-shifts/${someId}`],
  ["get", "/api/assignments"],
  ["post", "/api/assignments"],
  ["patch", `/api/assignments/${someId}`],
  ["delete", `/api/assignments/${someId}`],
  ["get", "/api/study/courses"],
  ["post", "/api/study/courses"],
  ["patch", `/api/study/courses/${someId}`],
  ["delete", `/api/study/courses/${someId}`],
  ["get", "/api/study/routines/academic"],
  ["put", "/api/study/routines/academic"],
  ["get", "/api/calendar-events"],
  ["post", "/api/calendar-events"],
  ["patch", `/api/calendar-events/${someId}`],
  ["delete", `/api/calendar-events/${someId}`],
  ["get", "/api/calendar?startDate=2026-01-01&endDate=2026-01-31"],
  ["post", "/api/account/tours"],
];

describe("authorization", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("health check is public", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.status, 200);
  });

  for (const [method, path] of protectedRoutes) {
    it(`${method.toUpperCase()} ${path.split("?")[0]} requires login`, async () => {
      const res = await request(app)[method](path).send({});
      assert.equal(res.status, 401);
    });
  }

  it("rejects a garbage token", async () => {
    const res = await request(app).get("/api/transactions").set("Cookie", "token=not-a-jwt");
    assert.equal(res.status, 401);
  });

  it("rejects a token signed with a different secret", async () => {
    const forged = jwt.sign({ userId: someId }, "some-other-secret");
    const res = await request(app).get("/api/transactions").set("Cookie", `token=${forged}`);
    assert.equal(res.status, 401);
  });

  it("rejects an expired token", async () => {
    const expired = jwt.sign({ userId: someId }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get("/api/transactions").set("Cookie", `token=${expired}`);
    assert.equal(res.status, 401);
  });

  it("rejects a token with no user id", async () => {
    const noUser = jwt.sign({}, process.env.JWT_SECRET);
    const res = await request(app).get("/api/transactions").set("Cookie", `token=${noUser}`);
    assert.equal(res.status, 401);
  });

  it("ignores a userId sent in the request body", async () => {
    const a = await registerUser(app, "Alice");
    const b = await registerUser(app, "Bob");

    const res = await a.agent
      .post("/api/transactions")
      .send({ type: "expense", amount: 5, category: "Food", userId: b.user.id });
    assert.equal(res.status, 201);

    // The record must belong to Alice, not to the userId in the body.
    const bobList = await b.agent.get("/api/transactions");
    assert.equal(bobList.body.count, 0);
    const aliceList = await a.agent.get("/api/transactions");
    assert.equal(aliceList.body.count, 1);
  });

  it("rejects a valid token whose user was deleted", async () => {
    const { agent, user } = await registerUser(app, "Gone");
    await mongoose.model("User").deleteOne({ _id: user.id });

    const res = await agent.get("/api/transactions");
    assert.equal(res.status, 401);
  });

  it("rejects a token from an older session generation", async () => {
    const { agent, user } = await registerUser(app, "Rotated");
    assert.equal((await agent.get("/api/transactions")).status, 200);

    await mongoose.model("User").updateOne({ _id: user.id }, { $inc: { tokenVersion: 1 } });

    assert.equal((await agent.get("/api/transactions")).status, 401);
  });

  it("still accepts tokens for accounts that have no tokenVersion yet (data from before this field)", async () => {
    const { user } = await registerUser(app, "Legacy");
    await mongoose.model("User").collection.updateOne(
      { _id: new mongoose.Types.ObjectId(user.id) },
      { $unset: { tokenVersion: "" } }
    );
    const legacyToken = jwt.sign({ userId: user.id }, process.env.JWT_SECRET);

    const res = await request(app).get("/api/transactions").set("Cookie", `token=${legacyToken}`);
    assert.equal(res.status, 200);
  });
});
