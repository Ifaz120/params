const { startTestDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { request } = require("./helpers/api");

const app = require("../src/app");

describe("Security headers (helmet)", () => {
  it("sends the standard protective headers", async () => {
    const res = await request(app).get("/api/health");

    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-frame-options"], "SAMEORIGIN");
    assert.ok(res.headers["strict-transport-security"]);
    assert.ok(res.headers["content-security-policy"]);
  });

  it("does not reveal that the server runs Express", async () => {
    const res = await request(app).get("/api/health");
    assert.equal(res.headers["x-powered-by"], undefined);
  });
});

describe("404 and error handling", () => {
  before(startTestDb);
  after(stopTestDb);

  it("answers an unknown route with a JSON 404", async () => {
    const res = await request(app).get("/api/does-not-exist");

    assert.equal(res.status, 404);
    assert.match(res.headers["content-type"], /json/);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message);
  });

  it("answers malformed JSON with a JSON 400, not a stack trace", async () => {
    const res = await request(app)
      .post("/api/auth/google")
      .set("Content-Type", "application/json")
      .send('{"credential": ');

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.doesNotMatch(JSON.stringify(res.body), /at .*\.js/);
  });

  it("answers an oversized body with 413", async () => {
    const res = await request(app)
      .post("/api/auth/google")
      .send({ credential: "x".repeat(200 * 1024) });

    assert.equal(res.status, 413);
    assert.equal(res.body.success, false);
  });
});
