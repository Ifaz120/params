// Rate limiters are switched OFF in the other test files (every supertest
// request comes from the same IP, so they would trip each other). This
// file switches them ON. It must set the flag BEFORE requiring the app.
// node --test runs each file in its own process, so the limiter's counters
// start empty here and do not leak into other files.
process.env.RATE_LIMIT_IN_TESTS = "true";

const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { request, googleCredential } = require("./helpers/api");

const app = require("../src/app");
const { GENERAL_MAX, AUTH_FAILURE_MAX } = require("../src/middleware/rateLimiters");

// The tests below run in order and share one IP, so they build on each other.
describe("Rate limiting", () => {
  before(startTestDb);
  after(stopTestDb);

  it("does not count successful sign-ins against the failed-sign-in limit", async () => {
    const credential = googleCredential({ sub: "rl1", email: "rl1@example.test" });

    for (let i = 0; i < AUTH_FAILURE_MAX + 3; i += 1) {
      const res = await request(app).post("/api/auth/google").send({ credential });
      assert.equal(res.status, 200, `good sign-in ${i + 1} must not be blocked`);
    }
  });

  it("does not lock out sign-in because logged-out visitors get 401 from /me", async () => {
    for (let i = 0; i < AUTH_FAILURE_MAX + 5; i += 1) {
      const res = await request(app).get("/api/auth/me");
      assert.equal(res.status, 401);
    }

    const credential = googleCredential({ sub: "rl2", email: "rl2@example.test" });
    const res = await request(app).post("/api/auth/google").send({ credential });
    assert.equal(res.status, 200);
  });

  it("stops repeated failed Google sign-ins with 429", async () => {
    const bad = () =>
      request(app).post("/api/auth/google").send({ credential: "not-a-real-token" });

    for (let i = 0; i < AUTH_FAILURE_MAX; i += 1) {
      const res = await bad();
      assert.equal(res.status, 401, `failed attempt ${i + 1} should still be a normal 401`);
    }

    const blocked = await bad();
    assert.equal(blocked.status, 429);
    assert.equal(blocked.body.success, false);
    assert.ok(blocked.headers["retry-after"]);
  });

  it("limits the whole API per IP, then answers 429", async () => {
    let lastStatus = 200;
    for (let i = 0; i < GENERAL_MAX + 5 && lastStatus !== 429; i += 1) {
      lastStatus = (await request(app).get("/api/health")).status;
    }

    assert.equal(lastStatus, 429);
  });

  it("cannot be bypassed by faking an X-Forwarded-For header", async () => {
    // With no trusted proxy the header must be ignored. This IP is already
    // over the limit, so a spoofed address must not get a fresh allowance.
    const res = await request(app)
      .get("/api/health")
      .set("X-Forwarded-For", "203.0.113.77");

    assert.equal(res.status, 429);
  });
});
