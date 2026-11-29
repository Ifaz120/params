// Account features: profile / onboarding, "log out everywhere", data export
// and account deletion. Everything runs against the in-memory database.
const { startTestDb, clearDb, stopTestDb, mongoose } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { request, registerUser, googleCredential } = require("./helpers/api");

const app = require("../src/app");
const User = require("../src/models/User");
const Routine = require("../src/models/Routine");
const RoutineOverride = require("../src/models/RoutineOverride");
const userOwnedModels = require("../src/models/userOwnedModels");

// Gives a user one record in every collection that holds user data.
async function seedAllData({ agent, user }) {
  const ok = (res) => assert.equal(res.status, 201, JSON.stringify(res.body));
  ok(await agent.post("/api/transactions").send({ type: "expense", amount: 12.5, category: "Food" }));
  ok(await agent.post("/api/work-shifts").send({ title: "Cafe", date: "2026-03-10", durationHours: 4, hourlyRate: 10 }));
  ok(await agent.post("/api/assignments").send({ title: "Essay" }));
  ok(await agent.post("/api/study/courses").send({ name: "Physics" }));
  ok(await agent.post("/api/calendar-events").send({ title: "Dentist", date: "2026-03-10" }));
  await Routine.create({ userId: user.id, type: "academic", entries: [{ title: "Maths", dayOfWeek: 1 }] });
  await RoutineOverride.create({ userId: user.id, routineType: "academic", date: "2026-03-10", entries: [{ title: "Exam" }] });
}

async function countsFor(userId) {
  const counts = {};
  for (const { name, model } of userOwnedModels) {
    counts[name] = await model.countDocuments({ userId });
  }
  return counts;
}

describe("account", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  describe("the list of user-owned collections", () => {
    it("includes every model that has a userId (so export and delete never miss one)", () => {
      const registered = new Set(userOwnedModels.map(({ model }) => model.modelName));
      const withUserId = Object.values(mongoose.models)
        .filter((m) => m.modelName !== "User" && m.schema.path("userId"))
        .map((m) => m.modelName);

      assert.ok(withUserId.length >= 7);
      for (const modelName of withUserId) {
        assert.ok(registered.has(modelName), `${modelName} is missing from userOwnedModels`);
      }
    });
  });

  describe("profile and onboarding state", () => {
    it("a brand-new Google user needs onboarding and has no completed profile", async () => {
      const { agent, user } = await registerUser(app, "Newbie");
      assert.equal(user.needsOnboarding, true);
      assert.equal(user.profileCompletedAt, null);

      const me = await agent.get("/api/auth/me");
      assert.equal(me.body.user.needsOnboarding, true);
      assert.equal(me.body.user.profileCompletedAt, null);
      assert.equal(me.body.user.avatar, "photo");
      assert.equal(me.body.user.country, "");
    });

    it("an account that existed before this feature does not need onboarding", async () => {
      // Created straight in the database, like old real accounts: none of
      // the new fields exist on it. No migration is involved.
      await User.collection.insertOne({
        googleId: "old-1",
        name: "Old Timer",
        email: "old@example.test",
        picture: "",
        tokenVersion: 0,
      });

      const res = await request(app)
        .post("/api/auth/google")
        .send({ credential: googleCredential({ sub: "old-1", email: "old@example.test", name: "Old Timer" }) });

      assert.equal(res.status, 200);
      assert.equal(res.body.user.needsOnboarding, false);
      assert.equal(res.body.user.profileCompletedAt, null);
    });

    it("saving name, country, currency and timezone completes the profile", async () => {
      const { agent } = await registerUser(app, "Dana");

      const res = await agent.patch("/api/account/profile").send({
        name: "  Dana Rahman ",
        country: "BD",
        currency: "BDT",
        timezone: "Asia/Dhaka",
      });

      assert.equal(res.status, 200, JSON.stringify(res.body));
      assert.equal(res.body.user.name, "Dana Rahman");
      assert.equal(res.body.user.country, "BD");
      assert.equal(res.body.user.currency, "BDT");
      assert.equal(res.body.user.timezone, "Asia/Dhaka");
      assert.equal(res.body.user.needsOnboarding, false);
      assert.ok(res.body.user.profileCompletedAt);

      const me = await agent.get("/api/auth/me");
      assert.equal(me.body.user.currency, "BDT");
    });

    it("a name-only change does not mark the profile as completed", async () => {
      const { agent } = await registerUser(app, "Eli");

      const res = await agent.patch("/api/account/profile").send({ name: "Eli Two" });

      assert.equal(res.status, 200);
      assert.equal(res.body.user.name, "Eli Two");
      assert.equal(res.body.user.profileCompletedAt, null);
      assert.equal(res.body.user.needsOnboarding, false);
    });

    it("can switch the avatar to initials and back", async () => {
      const { agent } = await registerUser(app, "Fay");

      const a = await agent.patch("/api/account/profile").send({ avatar: "initials" });
      assert.equal(a.body.user.avatar, "initials");
      const b = await agent.patch("/api/account/profile").send({ avatar: "photo" });
      assert.equal(b.body.user.avatar, "photo");
    });

    it("keeps a changed name when the user signs in with Google again", async () => {
      const { agent, email } = await registerUser(app, "Gus");
      await agent.patch("/api/account/profile").send({ name: "Chosen Name" });

      const again = await request(app)
        .post("/api/auth/google")
        .send({ credential: googleCredential({ sub: (await User.findOne({ email })).googleId, email, name: "Google Name" }) });

      assert.equal(again.status, 200);
      assert.equal(again.body.user.name, "Chosen Name");
    });

    const bad = [
      ["an empty name", { name: "   " }],
      ["a very long name", { name: "x".repeat(61) }],
      ["a name that is not a string", { name: { $gt: "" } }],
      ["a country that is not a real code", { country: "XX1" }],
      ["a lowercase country code", { country: "bd" }],
      ["an unknown currency", { currency: "ZZZ" }],
      ["a lowercase currency", { currency: "usd" }],
      ["an unknown timezone", { timezone: "Mars/Olympus_Mons" }],
      ["an unknown avatar mode", { avatar: "upload" }],
      ["an empty request", {}],
    ];

    for (const [label, body] of bad) {
      it(`rejects ${label} with 400 and changes nothing`, async () => {
        const { agent, email } = await registerUser(app, "Hal");
        const before = await User.findOne({ email }).lean();

        const res = await agent.patch("/api/account/profile").send(body);

        assert.equal(res.status, 400, JSON.stringify(res.body));
        assert.equal(res.body.success, false);
        const after = await User.findOne({ email }).lean();
        assert.deepEqual(after, before);
      });
    }

    it("cannot be used to change email, Google id or session version", async () => {
      const { agent, email } = await registerUser(app, "Ivy");
      const before = await User.findOne({ email }).lean();

      for (const field of [
        { email: "someone-else@example.test" },
        { googleId: "stolen" },
        { tokenVersion: 99 },
        { needsOnboarding: true },
        { name: "Ok", email: "x@example.test" },
      ]) {
        const res = await agent.patch("/api/account/profile").send(field);
        assert.equal(res.status, 400);
      }

      assert.deepEqual(await User.findOne({ email }).lean(), before);
    });

    it("requires a login", async () => {
      const res = await request(app).patch("/api/account/profile").send({ name: "Nope" });
      assert.equal(res.status, 401);
    });

    it("one user's change never touches another user", async () => {
      const alice = await registerUser(app, "Alice");
      const bob = await registerUser(app, "Bob");

      await alice.agent.patch("/api/account/profile").send({ name: "Alice Changed", currency: "EUR" });

      const bobMe = await bob.agent.get("/api/auth/me");
      assert.notEqual(bobMe.body.user.name, "Alice Changed");
      assert.equal(bobMe.body.user.currency, "");
    });

    it("\"skip for now\" ends the welcome step but leaves the profile incomplete", async () => {
      const { agent } = await registerUser(app, "Jo");

      const res = await agent.post("/api/account/onboarding/skip");

      assert.equal(res.status, 200);
      assert.equal(res.body.user.needsOnboarding, false);
      assert.equal(res.body.user.profileCompletedAt, null);
    });
  });

  describe("log out everywhere", () => {
    it("ends every session, including other devices", async () => {
      const first = await registerUser(app, "Kim");
      // A second device: sign in again as the same Google user.
      const stored = await User.findOne({ email: first.email });
      const second = request.agent(app);
      const signIn = await second
        .post("/api/auth/google")
        .send({ credential: googleCredential({ sub: stored.googleId, email: first.email }) });
      assert.equal(signIn.status, 200);

      assert.equal((await first.agent.get("/api/auth/me")).status, 200);
      assert.equal((await second.get("/api/auth/me")).status, 200);

      const res = await first.agent.post("/api/account/logout-all");
      assert.equal(res.status, 200);
      assert.match(res.headers["set-cookie"].join(";"), /token=;/);

      assert.equal((await first.agent.get("/api/auth/me")).status, 401);
      assert.equal((await second.get("/api/auth/me")).status, 401);
    });

    it("lets the user sign in again afterwards", async () => {
      const { agent, email } = await registerUser(app, "Lou");
      const stored = await User.findOne({ email });
      await agent.post("/api/account/logout-all");

      const again = await request.agent(app)
        .post("/api/auth/google")
        .send({ credential: googleCredential({ sub: stored.googleId, email }) });
      assert.equal(again.status, 200);
    });

    it("does not log out anybody else", async () => {
      const alice = await registerUser(app, "Alice");
      const bob = await registerUser(app, "Bob");

      await alice.agent.post("/api/account/logout-all");

      assert.equal((await bob.agent.get("/api/auth/me")).status, 200);
    });

    it("requires a login", async () => {
      assert.equal((await request(app).post("/api/account/logout-all")).status, 401);
    });
  });

  describe("data export", () => {
    it("contains the user's own data from every collection and nothing private", async () => {
      const alice = await registerUser(app, "Alice");
      const bob = await registerUser(app, "Bob");
      await seedAllData(alice);
      await seedAllData(bob);

      const res = await alice.agent.get("/api/account/export");

      assert.equal(res.status, 200);
      assert.match(res.headers["content-disposition"], /attachment; filename="params-export-\d{4}-\d{2}-\d{2}\.json"/);
      assert.equal(res.body.user.email, alice.email);

      for (const { name } of userOwnedModels) {
        assert.equal(res.body.data[name].length, 1, `${name} should have exactly Alice's one record`);
        assert.equal(String(res.body.data[name][0].userId), alice.user.id);
      }

      const text = JSON.stringify(res.body);
      assert.doesNotMatch(text, /tokenVersion|googleId|password/);
      assert.ok(!text.includes(bob.user.id), "Bob's id must not appear anywhere in Alice's export");
    });

    it("requires a login", async () => {
      assert.equal((await request(app).get("/api/account/export")).status, 401);
    });
  });

  describe("delete account", () => {
    it("refuses without the typed email, and deletes nothing", async () => {
      const alice = await registerUser(app, "Alice");
      await seedAllData(alice);

      for (const body of [{}, { confirmEmail: "wrong@example.test" }, { confirmEmail: 12345 }, { confirmEmail: null }]) {
        const res = await alice.agent.delete("/api/account").send(body);
        assert.equal(res.status, 400, JSON.stringify(body));
      }

      assert.ok(await User.findById(alice.user.id));
      for (const [name, count] of Object.entries(await countsFor(alice.user.id))) {
        assert.equal(count, 1, `${name} must be untouched`);
      }
    });

    it("deletes the user and everything they own, and ends their session", async () => {
      const alice = await registerUser(app, "Alice");
      await seedAllData(alice);

      const res = await alice.agent.delete("/api/account").send({ confirmEmail: alice.email.toUpperCase() });

      assert.equal(res.status, 200, JSON.stringify(res.body));
      assert.match(res.headers["set-cookie"].join(";"), /token=;/);
      assert.equal(await User.findById(alice.user.id), null);
      for (const [name, count] of Object.entries(await countsFor(alice.user.id))) {
        assert.equal(count, 0, `${name} should be gone`);
      }
      assert.equal((await alice.agent.get("/api/auth/me")).status, 401);
    });

    it("never touches another user's data", async () => {
      const alice = await registerUser(app, "Alice");
      const bob = await registerUser(app, "Bob");
      await seedAllData(alice);
      await seedAllData(bob);
      const bobBefore = await countsFor(bob.user.id);

      await alice.agent.delete("/api/account").send({ confirmEmail: alice.email });

      assert.deepEqual(await countsFor(bob.user.id), bobBefore);
      assert.ok(await User.findById(bob.user.id));
      assert.equal((await bob.agent.get("/api/auth/me")).status, 200);
    });

    it("is all-or-nothing: a failure part-way leaves everything in place", async () => {
      const alice = await registerUser(app, "Alice");
      await seedAllData(alice);

      // Make the LAST collection fail, so earlier ones were already deleted
      // inside the transaction and must be rolled back.
      const last = userOwnedModels[userOwnedModels.length - 1].model;
      const failing = mock.method(last, "deleteMany", () => {
        throw new Error("simulated database failure");
      });

      const res = await alice.agent.delete("/api/account").send({ confirmEmail: alice.email });
      failing.mock.restore();

      assert.equal(res.status, 500);
      assert.ok(await User.findById(alice.user.id), "user must still exist");
      for (const [name, count] of Object.entries(await countsFor(alice.user.id))) {
        assert.equal(count, 1, `${name} must have been rolled back`);
      }
    });

    it("requires a login", async () => {
      const res = await request(app).delete("/api/account").send({ confirmEmail: "a@b.test" });
      assert.equal(res.status, 401);
    });
  });
});
