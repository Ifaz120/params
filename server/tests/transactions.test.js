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

  // ---- Known gaps from the evaluation (todo = reported, not failing).

  it("answers 400 for an invalid date", { todo: "needs Zod validation (roadmap step 5)" }, async () => {
    const { agent } = await registerUser(app, "Tx");
    const res = await agent
      .post("/api/transactions")
      .send({ type: "expense", amount: 5, category: "Food", date: "not-a-date" });
    assert.equal(res.status, 400);
  });

  it("answers 400 when the category is not a string", { todo: "needs Zod validation (roadmap step 5)" }, async () => {
    const { agent } = await registerUser(app, "Tx");
    const res = await agent
      .post("/api/transactions")
      .send({ type: "expense", amount: 5, category: { x: 1 } });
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
