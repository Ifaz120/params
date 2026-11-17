const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { registerUser } = require("./helpers/api");

const app = require("../src/app");

describe("transactions and balance", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("creates a transaction for the logged-in user", async () => {
    const { agent, user } = await registerUser(app, "Tx");
    const res = await agent
      .post("/api/transactions")
      .send({ type: "expense", amount: 12.5, category: "Food", description: "Lunch" });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.amount, 12.5);
    assert.equal(String(res.body.data.userId), String(user.id));
  });

  it("rejects an invalid type, amount or category", async () => {
    const { agent } = await registerUser(app, "Tx");
    const bad = [
      { type: "gift", amount: 5, category: "Food" },
      { type: "expense", amount: 0, category: "Food" },
      { type: "expense", amount: -5, category: "Food" },
      { type: "expense", amount: "abc", category: "Food" },
      { type: "expense", amount: 5, category: "   " },
      { type: "expense", amount: 5 },
    ];

    for (const body of bad) {
      const res = await agent.post("/api/transactions").send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
    }
    assert.equal((await agent.get("/api/transactions")).body.count, 0);
  });

  it("calculates income, expense and balance", async () => {
    const { agent } = await registerUser(app, "Tx");
    await agent.post("/api/transactions").send({ type: "income", amount: 100, category: "Job" });
    await agent.post("/api/transactions").send({ type: "expense", amount: 30, category: "Food" });
    await agent.post("/api/transactions").send({ type: "expense", amount: 20, category: "Bus" });

    const { data } = (await agent.get("/api/transactions/summary")).body;
    assert.deepEqual(data, { income: 100, expense: 50, balance: 50 });
  });

  it("an empty account has a zero balance", async () => {
    const { agent } = await registerUser(app, "Tx");
    const { data } = (await agent.get("/api/transactions/summary")).body;
    assert.deepEqual(data, { income: 0, expense: 0, balance: 0 });
  });

  it("lists newest first and deletes a transaction", async () => {
    const { agent } = await registerUser(app, "Tx");
    await agent.post("/api/transactions").send({ type: "expense", amount: 1, category: "Old", date: "2026-01-01" });
    const newer = (await agent.post("/api/transactions").send({ type: "expense", amount: 2, category: "New", date: "2026-02-01" })).body.data;

    const list = (await agent.get("/api/transactions")).body.data;
    assert.equal(list[0].category, "New");

    const del = await agent.delete(`/api/transactions/${newer._id}`);
    assert.equal(del.status, 200);
    assert.equal((await agent.get("/api/transactions")).body.count, 1);

    const again = await agent.delete(`/api/transactions/${newer._id}`);
    assert.equal(again.status, 404);
  });

  // ---- Input validation (Zod, src/validation/transactionSchema.js).

  it("answers 400 for an invalid date", async () => {
    const { agent } = await registerUser(app, "Tx");
    const base = { type: "expense", amount: 5, category: "Food" };

    for (const date of ["not-a-date", "2026-02-30", "2026-13-01", "5", 20260101, "", null]) {
      const res = await agent.post("/api/transactions").send({ ...base, date });
      assert.equal(res.status, 400, `expected 400 for date ${JSON.stringify(date)}`);
    }
    assert.equal((await agent.get("/api/transactions")).body.count, 0);
  });

  it("accepts a date-only and a full ISO date", async () => {
    const { agent } = await registerUser(app, "Tx");
    const base = { type: "expense", amount: 5, category: "Food" };

    const dateOnly = await agent.post("/api/transactions").send({ ...base, date: "2026-03-15" });
    assert.equal(dateOnly.status, 201);
    assert.equal(dateOnly.body.data.date, "2026-03-15T00:00:00.000Z");

    const iso = await agent.post("/api/transactions").send({ ...base, date: "2026-03-15T10:30:00.000Z" });
    assert.equal(iso.status, 201);
  });

  it("answers 400 when category or description is not a string", async () => {
    const { agent } = await registerUser(app, "Tx");
    const base = { type: "expense", amount: 5, category: "Food" };

    for (const body of [
      { ...base, category: { x: 1 } },
      { ...base, category: ["Food"] },
      { ...base, category: 42 },
      { ...base, description: { x: 1 } },
      { ...base, description: 42 },
    ]) {
      const res = await agent.post("/api/transactions").send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
    }
  });

  it("rejects amounts that are not plain positive money numbers", async () => {
    const { agent } = await registerUser(app, "Tx");
    const base = { type: "expense", category: "Food" };

    for (const amount of ["5", "0x10", " 5 ", 12.345, 1_000_000_001, null, true, [5], {}]) {
      const res = await agent.post("/api/transactions").send({ ...base, amount });
      assert.equal(res.status, 400, `expected 400 for amount ${JSON.stringify(amount)}`);
    }
    // Very large JSON numbers become Infinity or are caught by the maximum.
    const huge = await agent
      .post("/api/transactions")
      .set("Content-Type", "application/json")
      .send('{"type":"expense","category":"Food","amount":1e999}');
    assert.equal(huge.status, 400);
  });

  it("accepts whole amounts, cents and the largest allowed amount", async () => {
    const { agent } = await registerUser(app, "Tx");
    const base = { type: "income", category: "Job" };

    for (const amount of [1, 0.01, 12.5, 19.99, 1_000_000_000]) {
      const res = await agent.post("/api/transactions").send({ ...base, amount });
      assert.equal(res.status, 201, `expected 201 for amount ${amount}`);
    }
  });

  it("rejects over-long text", async () => {
    const { agent } = await registerUser(app, "Tx");
    const base = { type: "expense", amount: 5, category: "Food" };

    for (const body of [
      { ...base, category: "x".repeat(51) },
      { ...base, description: "x".repeat(201) },
    ]) {
      const res = await agent.post("/api/transactions").send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body).slice(0, 80)}`);
    }
    assert.equal((await agent.get("/api/transactions")).body.count, 0);
  });

  it("drops fields it does not know, such as _id and userId", async () => {
    const { agent, user } = await registerUser(app, "Tx");
    const otherId = "000000000000000000000000";

    const res = await agent
      .post("/api/transactions")
      .send({ type: "expense", amount: 5, category: "Food", _id: otherId, userId: otherId, extra: "x" });

    assert.equal(res.status, 201);
    assert.notEqual(res.body.data._id, otherId);
    assert.equal(String(res.body.data.userId), String(user.id));
    assert.equal(res.body.data.extra, undefined);
  });

  it("trims text and says what is wrong in `message`", async () => {
    const { agent } = await registerUser(app, "Tx");

    const ok = await agent
      .post("/api/transactions")
      .send({ type: "expense", amount: 5, category: "  Food  ", description: "  Lunch  " });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.data.category, "Food");
    assert.equal(ok.body.data.description, "Lunch");

    const bad = await agent.post("/api/transactions").send({ type: "expense", amount: -5, category: "Food" });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.success, false);
    assert.equal(bad.body.message, "Amount must be greater than zero.");
    assert.equal(bad.body.errors[0].field, "amount");
  });

  it("answers 400 when the body is missing", async () => {
    const { agent } = await registerUser(app, "Tx");
    const res = await agent.post("/api/transactions");
    assert.equal(res.status, 400);
  });

  it("answers 4xx, not 500, for a malformed transaction id", async () => {
    const { agent } = await registerUser(app, "Tx");
    const res = await agent.delete("/api/transactions/not-an-id");
    assert.ok(res.status >= 400 && res.status < 500, `got ${res.status}`);
  });

  it("adds money without floating-point error (0.1 + 0.2 = 0.3)", { todo: "money is stored as floats (roadmap step 8)" }, async () => {
    const { agent } = await registerUser(app, "Tx");
    await agent.post("/api/transactions").send({ type: "income", amount: 0.1, category: "A" });
    await agent.post("/api/transactions").send({ type: "income", amount: 0.2, category: "B" });

    const { data } = (await agent.get("/api/transactions/summary")).body;
    assert.equal(data.income, 0.3);
  });
});
