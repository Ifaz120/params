// The Work <-> Balance rule: completing a work shift creates exactly one
// income transaction for that user, linked to the shift.
const { startTestDb, clearDb, stopTestDb, mongoose } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const { registerUser } = require("./helpers/api");

const app = require("../src/app");
const Transaction = require("../src/models/Transaction");
const WorkShift = require("../src/models/WorkShift");

const shiftBody = { title: "Cafe", date: "2026-03-10", durationHours: 3, hourlyRate: 33.33 };

async function createShift(agent, overrides = {}) {
  const res = await agent.post("/api/work-shifts").send({ ...shiftBody, ...overrides });
  assert.equal(res.status, 201);
  return res.body.data;
}

describe("Work <-> Balance", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("a new shift is scheduled and has no transaction", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);

    assert.equal(shift.status, "scheduled");
    assert.equal(shift.transactionId, null);
    assert.equal(await Transaction.countDocuments(), 0);
  });

  it("completing a shift creates one linked income transaction", async () => {
    const { agent, user } = await registerUser(app, "Work");
    const shift = await createShift(agent);

    const res = await agent.patch(`/api/work-shifts/${shift._id}/complete`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, "completed");

    const transactions = await Transaction.find();
    assert.equal(transactions.length, 1);
    const tx = transactions[0];
    assert.equal(tx.type, "income");
    assert.equal(tx.amount, 99.99); // 3h x 33.33, rounded to 2 decimals
    assert.equal(tx.category, "Work earnings");
    assert.equal(String(tx.userId), String(user.id));
    assert.equal(String(res.body.data.transactionId), String(tx._id));

    const { data } = (await agent.get("/api/transactions/summary")).body;
    assert.equal(data.balance, 99.99);
  });

  it("completing twice does not create a duplicate transaction", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);

    await agent.patch(`/api/work-shifts/${shift._id}/complete`);
    const second = await agent.patch(`/api/work-shifts/${shift._id}/complete`);

    assert.equal(second.status, 409);
    assert.equal(await Transaction.countDocuments(), 1);
  });

  it("simultaneous completion requests create exactly one transaction", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);

    const results = await Promise.all(
      Array.from({ length: 5 }, () => agent.patch(`/api/work-shifts/${shift._id}/complete`))
    );

    const successes = results.filter((r) => r.status === 200);
    assert.equal(successes.length, 1, `statuses: ${results.map((r) => r.status)}`);
    assert.equal(await Transaction.countDocuments(), 1);
  });

  it("is all-or-nothing: if saving the shift fails, no transaction is left behind", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);

    const failing = mock.method(WorkShift.prototype, "save", async () => {
      throw new Error("simulated failure");
    });

    const res = await agent.patch(`/api/work-shifts/${shift._id}/complete`);
    failing.mock.restore();

    assert.equal(res.status, 500);
    assert.equal(await Transaction.countDocuments(), 0);
    const stored = await WorkShift.findById(shift._id);
    assert.equal(stored.status, "scheduled");
  });

  it("a completed shift cannot be edited until it is reopened", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);
    await agent.patch(`/api/work-shifts/${shift._id}/complete`);

    const edit = await agent.patch(`/api/work-shifts/${shift._id}`).send({ title: "Changed" });
    assert.equal(edit.status, 400);
  });

  it("deleting a completed shift also removes its earnings, restoring the balance", async () => {
    const { agent } = await registerUser(app, "Work");
    await agent.post("/api/transactions").send({ type: "income", amount: 40, category: "Gift" });
    const before = (await agent.get("/api/transactions/summary")).body.data;

    const shift = await createShift(agent);
    await agent.patch(`/api/work-shifts/${shift._id}/complete`);
    assert.equal((await agent.get("/api/transactions/summary")).body.data.balance, 139.99);

    const del = await agent.delete(`/api/work-shifts/${shift._id}`);
    assert.equal(del.status, 200);

    assert.equal(await WorkShift.countDocuments(), 0);
    assert.equal(await Transaction.countDocuments(), 1); // only the unrelated gift remains
    assert.deepEqual((await agent.get("/api/transactions/summary")).body.data, before);
  });

  it("deleting a completed shift only removes its own transaction, not other users'", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const a = await createShift(alice.agent);
    const b = await createShift(bob.agent);
    await alice.agent.patch(`/api/work-shifts/${a._id}/complete`);
    await bob.agent.patch(`/api/work-shifts/${b._id}/complete`);

    await alice.agent.delete(`/api/work-shifts/${a._id}`);

    assert.equal((await alice.agent.get("/api/transactions/summary")).body.data.balance, 0);
    assert.equal((await bob.agent.get("/api/transactions/summary")).body.data.balance, 99.99);
  });

  it("deleting a completed shift is all-or-nothing", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);
    await agent.patch(`/api/work-shifts/${shift._id}/complete`);

    const failing = mock.method(WorkShift, "deleteOne", async () => {
      throw new Error("simulated failure");
    });
    const res = await agent.delete(`/api/work-shifts/${shift._id}`);
    failing.mock.restore();

    assert.equal(res.status, 500);
    assert.equal(await Transaction.countDocuments(), 1, "transaction was removed although the shift survived");
    assert.equal(await WorkShift.countDocuments(), 1);
  });

  it("a scheduled shift can be edited and deleted without touching the balance", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);

    const edit = await agent.patch(`/api/work-shifts/${shift._id}`).send({ hourlyRate: 20 });
    assert.equal(edit.status, 200);
    assert.equal(edit.body.data.hourlyRate, 20);

    const del = await agent.delete(`/api/work-shifts/${shift._id}`);
    assert.equal(del.status, 200);
    assert.equal(await Transaction.countDocuments(), 0);
  });

  it("rejects an invalid shift", async () => {
    const { agent } = await registerUser(app, "Work");
    const bad = [
      { title: "" },
      { date: "nope" },
      { durationHours: 0 },
      { durationHours: -2 },
      { hourlyRate: 0 },
      { hourlyRate: "abc" },
    ];
    for (const overrides of bad) {
      const res = await agent.post("/api/work-shifts").send({ ...shiftBody, ...overrides });
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(overrides)}`);
    }
  });

  it("a transaction created by a shift cannot be deleted directly", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);
    const done = (await agent.patch(`/api/work-shifts/${shift._id}/complete`)).body.data;

    const res = await agent.delete(`/api/transactions/${done.transactionId}`);

    assert.equal(res.status, 409);
    assert.match(res.body.message, /work shift/i);
    // Nothing changed: the transaction and the completed shift both remain.
    assert.equal(await Transaction.countDocuments(), 1);
    assert.equal((await WorkShift.findById(shift._id)).status, "completed");
  });

  it("a completed shift can be reopened, which removes its transaction", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);
    await agent.patch(`/api/work-shifts/${shift._id}/complete`);

    const res = await agent.patch(`/api/work-shifts/${shift._id}/reopen`);
    assert.equal(res.status, 200);
    assert.equal(await Transaction.countDocuments(), 0);
    assert.equal((await WorkShift.findById(shift._id)).status, "scheduled");
    assert.equal((await agent.get("/api/transactions/summary")).body.data.balance, 0);
  });

  it("the database refuses two shifts linked to one transaction", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);
    const done = (await agent.patch(`/api/work-shifts/${shift._id}/complete`)).body.data;
    const other = await createShift(agent, { title: "Other" });

    await assert.rejects(
      WorkShift.updateOne({ _id: other._id }, { $set: { transactionId: done.transactionId, status: "completed" } })
    );
  });

  it("a reopened shift can be edited and completed again, once", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);
    await agent.patch(`/api/work-shifts/${shift._id}/complete`);
    await agent.patch(`/api/work-shifts/${shift._id}/reopen`);

    const edit = await agent.patch(`/api/work-shifts/${shift._id}`).send({ hourlyRate: 10, durationHours: 2 });
    assert.equal(edit.status, 200);

    const done = await agent.patch(`/api/work-shifts/${shift._id}/complete`);
    assert.equal(done.status, 200);
    assert.equal(await Transaction.countDocuments(), 1);
    assert.equal((await agent.get("/api/transactions/summary")).body.data.balance, 20);
  });

  it("reopening a shift that is not completed is refused", async () => {
    const { agent } = await registerUser(app, "Work");
    const shift = await createShift(agent);
    const res = await agent.patch(`/api/work-shifts/${shift._id}/reopen`);
    assert.equal(res.status, 409);
  });

  it("a user cannot reopen or delete-with-earnings another user's shift", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const shift = await createShift(alice.agent);
    await alice.agent.patch(`/api/work-shifts/${shift._id}/complete`);

    assert.equal((await bob.agent.patch(`/api/work-shifts/${shift._id}/reopen`)).status, 404);
    assert.equal((await bob.agent.delete(`/api/work-shifts/${shift._id}`)).status, 404);
    assert.equal(await Transaction.countDocuments(), 1);
    assert.equal((await WorkShift.findById(shift._id)).status, "completed");
  });

  it("reopen and delete still work when the transaction was already lost (data from before this fix)", async () => {
    const { agent } = await registerUser(app, "Work");
    const one = await createShift(agent, { title: "One" });
    const two = await createShift(agent, { title: "Two" });
    const doneOne = (await agent.patch(`/api/work-shifts/${one._id}/complete`)).body.data;
    const doneTwo = (await agent.patch(`/api/work-shifts/${two._id}/complete`)).body.data;

    // Simulate the old bug: the transactions vanished, shifts still say "completed".
    await Transaction.deleteMany({ _id: { $in: [doneOne.transactionId, doneTwo.transactionId] } });

    const reopen = await agent.patch(`/api/work-shifts/${one._id}/reopen`);
    assert.equal(reopen.status, 200);
    assert.equal((await WorkShift.findById(one._id)).status, "scheduled");

    const del = await agent.delete(`/api/work-shifts/${two._id}`);
    assert.equal(del.status, 200);
    assert.equal(await WorkShift.countDocuments({ _id: two._id }), 0);
  });

  it("answers 4xx, not 500, for a malformed shift id", async () => {
    const { agent } = await registerUser(app, "Work");
    for (const [method, path] of [
      ["patch", "/api/work-shifts/not-an-id"],
      ["patch", "/api/work-shifts/not-an-id/complete"],
      ["patch", "/api/work-shifts/not-an-id/reopen"],
      ["delete", "/api/work-shifts/not-an-id"],
    ]) {
      const res = await agent[method](path).send({});
      assert.equal(res.status, 400, `${method} ${path} gave ${res.status}`);
    }
  });
});
