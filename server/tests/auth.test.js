const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { request, registerUser, googleCredential } = require("./helpers/api");

const app = require("../src/app");
const User = require("../src/models/User");
const Transaction = require("../src/models/Transaction");

const google = (payload) =>
  request(app).post("/api/auth/google").send({ credential: googleCredential(payload) });

describe("Google sign-in (the only way to sign in)", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("creates an account for a new Google user and logs them in", async () => {
    const res = await google({ sub: "g1", email: "Ada@Example.test", name: "Ada" });

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, "ada@example.test"); // normalised
    assert.equal(res.body.user.name, "Ada");
    assert.equal(res.body.user.password, undefined);

    const cookie = res.headers["set-cookie"].join(";");
    assert.match(cookie, /token=/);
    assert.match(cookie, /HttpOnly/i);

    const stored = await User.findOne({ email: "ada@example.test" }).select("+password");
    assert.equal(stored.googleId, "g1");
    assert.equal(stored.password, undefined);
  });

  it("a returning Google user gets the same account, not a new one", async () => {
    const first = await google({ sub: "g1", email: "ada@example.test" });
    const second = await google({ sub: "g1", email: "ada@example.test" });

    assert.equal(second.status, 200);
    assert.equal(second.body.user.id, first.body.user.id);
    assert.equal(await User.countDocuments(), 1);
  });

  it("falls back to the email name when Google sends no name", async () => {
    const res = await request(app)
      .post("/api/auth/google")
      .send({ credential: JSON.stringify({ sub: "g2", email: "nameless@example.test", email_verified: true }) });

    assert.equal(res.status, 200);
    assert.equal(res.body.user.name, "nameless");
  });

  it("refuses a Google account whose email is not verified, and creates nothing", async () => {
    const res = await google({ sub: "g3", email: "x@example.test", email_verified: false });

    assert.equal(res.status, 401);
    assert.equal(await User.countDocuments(), 0);
  });

  it("answers 400 without a credential and 401 for an invalid one", async () => {
    const none = await request(app).post("/api/auth/google").send({});
    assert.equal(none.status, 400);

    const notText = await request(app).post("/api/auth/google").send({ credential: { a: 1 } });
    assert.equal(notText.status, 400);

    const bad = await request(app).post("/api/auth/google").send({ credential: "not-a-valid-token" });
    assert.equal(bad.status, 401);
    assert.equal(await User.countDocuments(), 0);
  });

  it("refuses an email that is already connected to a different Google account", async () => {
    await google({ sub: "g-original", email: "ada@example.test" });
    const res = await google({ sub: "g-different", email: "ada@example.test" });

    assert.equal(res.status, 409);
    assert.equal(await User.countDocuments(), 1);
    assert.equal((await User.findOne()).googleId, "g-original");
  });

  describe("accounts created before Google-only sign-in (they have a password)", () => {
    async function oldPasswordAccount() {
      const user = await User.create({
        name: "Old User",
        email: "old@example.test",
        password: await bcrypt.hash("old-password-123", 4),
      });
      // A session that was issued before the switch to Google-only.
      const oldToken = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
      return { user, oldToken };
    }

    it("signing in with the same Google email opens the same account, with all its data", async () => {
      const { user } = await oldPasswordAccount();
      await Transaction.create({ userId: user._id, type: "income", amount: 25, category: "Gift" });

      const res = await google({ sub: "g-old", email: "old@example.test", name: "Old User" });

      assert.equal(res.status, 200);
      assert.equal(res.body.user.id, String(user._id));
      assert.equal(await User.countDocuments(), 1, "a duplicate account was created");

      const agent = request.agent(app);
      await agent.post("/api/auth/google").send({ credential: googleCredential({ sub: "g-old", email: "old@example.test" }) });
      const summary = await agent.get("/api/transactions/summary");
      assert.equal(summary.body.data.balance, 25);
    });

    it("deletes the old password when connecting to Google", async () => {
      const { user } = await oldPasswordAccount();
      await google({ sub: "g-old", email: "old@example.test" });

      const stored = await User.findById(user._id).select("+password");
      assert.equal(stored.googleId, "g-old");
      assert.equal(stored.password, undefined);
    });

    it("revokes every session issued before the connection", async () => {
      const { oldToken } = await oldPasswordAccount();

      const before = await request(app).get("/api/transactions").set("Cookie", `token=${oldToken}`);
      assert.equal(before.status, 200);

      await google({ sub: "g-old", email: "old@example.test" });

      const after = await request(app).get("/api/transactions").set("Cookie", `token=${oldToken}`);
      assert.equal(after.status, 401);
    });

    it("later Google sign-ins keep the new session valid", async () => {
      await oldPasswordAccount();
      const first = await google({ sub: "g-old", email: "old@example.test" });
      const cookie = first.headers["set-cookie"].map((c) => c.split(";")[0]).join("; ");

      await google({ sub: "g-old", email: "old@example.test" }); // sign in again elsewhere

      const res = await request(app).get("/api/transactions").set("Cookie", cookie);
      assert.equal(res.status, 200);
    });
  });
});

describe("sessions", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("returns the current user from /me and never the password", async () => {
    const { agent, email } = await registerUser(app, "Me");
    const res = await agent.get("/api/auth/me");

    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, email);
    assert.equal(res.body.user.password, undefined);
  });

  it("logout clears the cookie", async () => {
    const { agent } = await registerUser(app, "Out");
    const res = await agent.post("/api/auth/logout");

    assert.equal(res.status, 200);
    assert.match(res.headers["set-cookie"].join(";"), /token=;/);
  });
});

describe("password sign-in is switched off by default", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("register and login are not available, and register creates nothing", async () => {
    assert.notEqual(process.env.PASSWORD_AUTH_ENABLED, "true");

    const register = await request(app)
      .post("/api/auth/register")
      .send({ name: "Eve", email: "eve@example.test", password: "longenough1" });
    assert.equal(register.status, 404);
    assert.match(register.body.message, /Google/);
    assert.equal(await User.countDocuments(), 0);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ email: "eve@example.test", password: "longenough1" });
    assert.equal(login.status, 404);
  });

  it("an old account's password cannot be used to log in", async () => {
    await User.create({
      name: "Old",
      email: "old@example.test",
      password: await bcrypt.hash("old-password-123", 4),
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "old@example.test", password: "old-password-123" });
    assert.equal(res.status, 404);
    assert.equal(res.headers["set-cookie"], undefined);
  });
});

// The password code is kept (switched off) so it can be restored once email
// verification exists. These tests make sure it still works when switched on.
describe("password sign-in when PASSWORD_AUTH_ENABLED=true (dormant code)", () => {
  before(async () => {
    process.env.PASSWORD_AUTH_ENABLED = "true";
    await startTestDb();
  });
  after(async () => {
    delete process.env.PASSWORD_AUTH_ENABLED;
    await stopTestDb();
  });
  beforeEach(clearDb);

  it("registers, stores only a bcrypt hash, and logs in with the right password", async () => {
    const reg = await request(app)
      .post("/api/auth/register")
      .send({ name: "Ada", email: "Ada@Example.test", password: "longenough1" });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.user.email, "ada@example.test");

    const stored = await User.findOne({ email: "ada@example.test" }).select("+password");
    assert.match(stored.password, /^\$2[aby]\$/);

    const ok = await request(app).post("/api/auth/login").send({ email: "ada@example.test", password: "longenough1" });
    assert.equal(ok.status, 200);
    const wrong = await request(app).post("/api/auth/login").send({ email: "ada@example.test", password: "wrong-password" });
    assert.equal(wrong.status, 401);
  });

  // ---- Known gaps that must be fixed BEFORE this flag is ever enabled.
  it("answers 400, not 500, when the name is not a string", { todo: "needs Zod validation before password sign-in returns" }, async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: { evil: true }, email: "x@example.test", password: "longenough1" });
    assert.equal(res.status, 400);
  });

  it("rate-limits repeated failed logins", { todo: "needs rate limiting before password sign-in returns" }, async () => {
    await request(app).post("/api/auth/register").send({ name: "B", email: "b@example.test", password: "longenough1" });
    let last;
    for (let i = 0; i < 30; i++) {
      last = await request(app).post("/api/auth/login").send({ email: "b@example.test", password: "wrong-password" });
    }
    assert.equal(last.status, 429);
  });
});
