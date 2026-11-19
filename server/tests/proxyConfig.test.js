const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { request } = require("./helpers/api");

const { trustProxyHops } = require("../src/config/proxy");
const app = require("../src/app");

describe("trustProxyHops (how many proxies to trust)", () => {
  it("trusts nothing outside production", () => {
    assert.equal(trustProxyHops({ NODE_ENV: "test", TRUST_PROXY_HOPS: "2" }), false);
    assert.equal(trustProxyHops({ NODE_ENV: "development" }), false);
  });

  it("defaults to one proxy (Render only) in production", () => {
    assert.equal(trustProxyHops({ NODE_ENV: "production" }), 1);
    assert.equal(trustProxyHops({ NODE_ENV: "production", TRUST_PROXY_HOPS: "" }), 1);
  });

  it("reads the number of hops from TRUST_PROXY_HOPS", () => {
    assert.equal(trustProxyHops({ NODE_ENV: "production", TRUST_PROXY_HOPS: "2" }), 2);
  });

  it("refuses nonsense instead of silently guessing", () => {
    for (const bad of ["0", "-1", "4", "two", "1.5"]) {
      assert.throws(
        () => trustProxyHops({ NODE_ENV: "production", TRUST_PROXY_HOPS: bad }),
        /TRUST_PROXY_HOPS/,
        `"${bad}" should be rejected`
      );
    }
  });
});

describe("Client IP behind Vercel then Render", () => {
  // Vercel sends the visitor's address; Render then appends Vercel's address:
  //   X-Forwarded-For: <visitor>, <vercel>
  const header = "198.51.100.9, 203.0.113.5";

  const ipSeenBy = async (hops) => {
    const probe = express();
    probe.set("trust proxy", hops);
    probe.get("/ip", (req, res) => res.json({ ip: req.ip }));
    const res = await request(probe).get("/ip").set("X-Forwarded-For", header);
    return res.body.ip;
  };

  it("with 1 hop every visitor looks like Vercel (one shared rate-limit bucket)", async () => {
    assert.equal(await ipSeenBy(1), "203.0.113.5");
  });

  it("with 2 hops the real visitor address is used", async () => {
    assert.equal(await ipSeenBy(2), "198.51.100.9");
  });
});

describe("API responses are never cached", () => {
  it("sends Cache-Control: no-store, including on errors", async () => {
    for (const path of ["/api/health", "/api/transactions", "/api/does-not-exist"]) {
      const res = await request(app).get(path);
      assert.equal(res.headers["cache-control"], "no-store", `${path} must be no-store`);
    }
  });
});
