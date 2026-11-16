const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { validateEnv } = require("../src/config/env");

const good = {
  MONGO_URI: "mongodb://example",
  JWT_SECRET: "x".repeat(40),
  GOOGLE_CLIENT_ID: "id",
};

describe("validateEnv", () => {
  it("accepts a complete development environment", () => {
    assert.doesNotThrow(() => validateEnv(good));
  });

  it("names every missing variable but never prints values", () => {
    assert.throws(
      () => validateEnv({ JWT_SECRET: "secret-value-should-not-appear".padEnd(40, "x") }),
      (err) =>
        /MONGO_URI is missing/.test(err.message) &&
        /GOOGLE_CLIENT_ID is missing/.test(err.message) &&
        !/secret-value-should-not-appear/.test(err.message)
    );
  });

  it("treats a blank value as missing", () => {
    assert.throws(() => validateEnv({ ...good, MONGO_URI: "   " }), /MONGO_URI is missing/);
  });

  it("requires CLIENT_URL in production only", () => {
    assert.doesNotThrow(() => validateEnv(good));
    assert.throws(
      () => validateEnv({ ...good, NODE_ENV: "production" }),
      /CLIENT_URL is missing/
    );
    assert.doesNotThrow(() =>
      validateEnv({ ...good, NODE_ENV: "production", CLIENT_URL: "https://app.example" })
    );
  });
});
