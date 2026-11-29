// Proves the safety guards in tests/helpers/testEnv.js work: the test
// process can never connect to MongoDB Atlas or any non-local database.
const { mongoose } = require("./helpers/testEnv");
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

describe("test safety guards", () => {
  it("has no MONGO_URI in the test environment", () => {
    assert.equal(process.env.MONGO_URI, undefined);
    assert.equal(process.env.NODE_ENV, "test");
  });

  it("refuses to connect to an Atlas-style address", () => {
    // Fake address: the guard must throw before any connection is tried.
    assert.throws(
      () => mongoose.connect("mongodb+srv://user:pass@cluster0.example.mongodb.net/params"),
      /SAFETY STOP/
    );
  });

  it("refuses to connect to any remote host", () => {
    assert.throws(
      () => mongoose.connect("mongodb://db.example.com:27017/params"),
      /SAFETY STOP/
    );
  });

  it("never contacts Google: sign-in verification is replaced by a local fake", async () => {
    const { OAuth2Client } = require("google-auth-library");
    const ticket = await new OAuth2Client("x").verifyIdToken({ idToken: '{"sub":"1"}' });
    assert.equal(ticket.getPayload().sub, "1");
    await assert.rejects(new OAuth2Client("x").verifyIdToken({ idToken: "garbage" }));
  });

  it("does not load the .env file", () => {
    assert.equal(process.env.GOOGLE_CLIENT_ID, "test-google-client-id");
    assert.equal(process.env.CLIENT_URL, undefined);
  });
});
