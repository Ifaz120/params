// Paid vs owed shifts. Completing a shift asks whether the money has
// arrived: "yes" adds income at once (as before); "not yet" leaves the shift
// owed (paid: false, no transaction) until POST /api/work-shifts/pay.
const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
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

// Creates a shift and completes it as "not paid yet".
async function owedShift(agent, overrides = {}) {
  const shift = await createShift(agent, overrides);
  const res = await agent.patch(`/api/work-shifts/${shift._id}/complete`).send({ paid: false });
  assert.equal(res.status, 200);
  return res.body.data;
}

const balanceOf = async (agent) => (await agent.get("/api/transactions/summary")).body.data.balance;

describe("Work shift payment (paid vs owed)", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  describe("completing", () => {
    it("with no body still adds the income at once (older clients)", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await createShift(agent);

      const res = await agent.patch(`/api/work-shifts/${shift._id}/complete`);
      assert.equal(res.status, 200);
      assert.equal(res.body.data.paid, true);
      assert.ok(res.body.data.transactionId);
      assert.equal(await balanceOf(agent), 99.99);
    });

    it("with paid: true adds the income dated on the shift day", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await createShift(agent);

      const res = await agent.patch(`/api/work-shifts/${shift._id}/complete`).send({ paid: true });
      assert.equal(res.status, 200);

      const [tx] = await Transaction.find();
      assert.equal(tx.amount, 99.99);
      assert.equal(tx.date.toISOString().slice(0, 10), "2026-03-10");
      assert.equal(res.body.data.paidAt.slice(0, 10), "2026-03-10");
    });

    it("with paid: true accepts a different amount and payment day", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await createShift(agent);

      const res = await agent
        .patch(`/api/work-shifts/${shift._id}/complete`)
        .send({ paid: true, amount: 90.5, paidOn: "2026-03-12" });
      assert.equal(res.status, 200);

      const [tx] = await Transaction.find();
      assert.equal(tx.amount, 90.5);
      assert.equal(tx.date.toISOString().slice(0, 10), "2026-03-12");
    });

    it("with paid: false completes the shift but adds no income", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);

      assert.equal(shift.status, "completed");
      assert.equal(shift.paid, false);
      assert.equal(shift.transactionId, null);
      assert.equal(shift.paidAt, null);
      assert.equal(await Transaction.countDocuments(), 0);
      assert.equal(await balanceOf(agent), 0);
    });

    it("refuses an amount or date on an unpaid completion, and bad values", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await createShift(agent);

      for (const body of [
        { paid: false, amount: 10 },
        { paid: false, paidOn: "2026-03-12" },
        { paid: "no" },
        { paid: true, amount: 0 },
        { paid: true, amount: -5 },
        { paid: true, amount: "10" },
        { paid: true, amount: 1.234 },
        { paid: true, paidOn: "2026-02-30" },
      ]) {
        const res = await agent.patch(`/api/work-shifts/${shift._id}/complete`).send(body);
        assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
      }

      assert.equal((await WorkShift.findById(shift._id)).status, "scheduled");
      assert.equal(await Transaction.countDocuments(), 0);
    });

    it("an owed shift cannot be completed again or edited", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);

      const again = await agent.patch(`/api/work-shifts/${shift._id}/complete`).send({ paid: true });
      assert.equal(again.status, 409);
      const edit = await agent.patch(`/api/work-shifts/${shift._id}`).send({ title: "X" });
      assert.equal(edit.status, 400);
      assert.equal(await Transaction.countDocuments(), 0);
    });
  });

  describe("marking as paid", () => {
    it("pays one owed shift: income dated on the payment day, linked to the shift", async () => {
      const { agent, user } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);

      const res = await agent
        .post("/api/work-shifts/pay")
        .send({ paidOn: "2026-03-20", payments: [{ shiftId: shift._id }] });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.total, 99.99);
      assert.equal(res.body.data.shifts.length, 1);

      const [tx] = await Transaction.find();
      assert.equal(tx.type, "income");
      assert.equal(tx.category, "Work earnings");
      assert.equal(tx.amount, 99.99);
      assert.equal(tx.date.toISOString().slice(0, 10), "2026-03-20");
      assert.match(tx.description, /Cafe.*2026-03-10/);
      assert.equal(String(tx.userId), String(user.id));

      const stored = await WorkShift.findById(shift._id);
      assert.equal(stored.paid, true);
      assert.equal(String(stored.transactionId), String(tx._id));
      assert.equal(stored.paidAt.toISOString().slice(0, 10), "2026-03-20");
      assert.equal(await balanceOf(agent), 99.99);
    });

    it("pays several shifts at once, one transaction each, with edited amounts", async () => {
      const { agent } = await registerUser(app, "Pay");
      const a = await owedShift(agent, { title: "Mon" });
      const b = await owedShift(agent, { title: "Tue" });
      const c = await owedShift(agent, { title: "Wed" });

      const res = await agent.post("/api/work-shifts/pay").send({
        paidOn: "2026-03-20",
        payments: [{ shiftId: a._id }, { shiftId: b._id, amount: 80 }, { shiftId: c._id, amount: 100.01 }],
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.total, 280);
      assert.equal(await Transaction.countDocuments(), 3);
      assert.equal(await WorkShift.countDocuments({ paid: true }), 3);
      assert.equal(await balanceOf(agent), 280);

      // Each shift points to its own transaction.
      const links = (await WorkShift.find()).map((s) => String(s.transactionId));
      assert.equal(new Set(links).size, 3);
    });

    it("defaults the payment day to today when none is sent", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);

      const res = await agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: shift._id }] });
      assert.equal(res.status, 200);
      const [tx] = await Transaction.find();
      assert.ok(Math.abs(tx.date.getTime() - Date.now()) < 60_000);
    });

    it("is all or nothing: one shift that is not owed means none are paid", async () => {
      const { agent } = await registerUser(app, "Pay");
      const owed = await owedShift(agent, { title: "Owed" });
      const scheduled = await createShift(agent, { title: "Scheduled" });
      const alreadyPaid = await createShift(agent, { title: "Paid" });
      await agent.patch(`/api/work-shifts/${alreadyPaid._id}/complete`).send({ paid: true });

      for (const other of [scheduled, alreadyPaid]) {
        const res = await agent
          .post("/api/work-shifts/pay")
          .send({ payments: [{ shiftId: owed._id }, { shiftId: other._id }] });
        assert.equal(res.status, 409);
      }

      assert.equal(await Transaction.countDocuments(), 1); // only the "Paid" one
      assert.equal((await WorkShift.findById(owed._id)).paid, false);
    });

    it("is all or nothing when the database fails halfway", async () => {
      const { agent } = await registerUser(app, "Pay");
      const a = await owedShift(agent, { title: "A" });
      const b = await owedShift(agent, { title: "B" });

      let calls = 0;
      const original = WorkShift.findOneAndUpdate;
      const failing = mock.method(WorkShift, "findOneAndUpdate", function (...args) {
        calls += 1;
        if (calls === 2) throw new Error("simulated failure");
        return original.apply(this, args);
      });

      const res = await agent
        .post("/api/work-shifts/pay")
        .send({ payments: [{ shiftId: a._id }, { shiftId: b._id }] });
      failing.mock.restore();

      assert.equal(res.status, 500);
      assert.equal(await Transaction.countDocuments(), 0);
      assert.equal(await WorkShift.countDocuments({ paid: false }), 2);
    });

    it("paying the same shift twice is refused; simultaneous requests pay once", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);

      const results = await Promise.all(
        Array.from({ length: 5 }, () =>
          agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: shift._id }] })
        )
      );
      assert.equal(results.filter((r) => r.status === 200).length, 1, `statuses: ${results.map((r) => r.status)}`);
      assert.equal(await Transaction.countDocuments(), 1);

      const again = await agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: shift._id }] });
      assert.equal(again.status, 409);
      assert.equal(await Transaction.countDocuments(), 1);
    });

    it("rejects a bad request body", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);
      const id = shift._id;

      for (const body of [
        {},
        { payments: [] },
        { payments: "x" },
        { payments: [{ shiftId: "not-an-id" }] },
        { payments: [{ shiftId: id }, { shiftId: id }] },
        { payments: [{ shiftId: id, amount: 0 }] },
        { payments: [{ shiftId: id, amount: 1.234 }] },
        { payments: [{ shiftId: id }], paidOn: "nope" },
        { payments: Array.from({ length: 101 }, () => ({ shiftId: "507f1f77bcf86cd799439011" })) },
      ]) {
        const res = await agent.post("/api/work-shifts/pay").send(body);
        assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body).slice(0, 80)}`);
      }
      assert.equal(await Transaction.countDocuments(), 0);
    });

    it("a user cannot pay someone else's owed shift, even mixed with their own", async () => {
      const alice = await registerUser(app, "Alice");
      const bob = await registerUser(app, "Bob");
      const aliceShift = await owedShift(alice.agent);
      const bobShift = await owedShift(bob.agent);

      const alone = await bob.agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: aliceShift._id }] });
      assert.equal(alone.status, 404);

      const mixed = await bob.agent
        .post("/api/work-shifts/pay")
        .send({ payments: [{ shiftId: bobShift._id }, { shiftId: aliceShift._id }] });
      assert.equal(mixed.status, 404);

      assert.equal(await Transaction.countDocuments(), 0);
      assert.equal((await WorkShift.findById(aliceShift._id)).paid, false);
      assert.equal((await WorkShift.findById(bobShift._id)).paid, false);
    });

    it("the earnings of a paid-later shift cannot be deleted from Balance", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);
      const paid = (await agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: shift._id }] })).body.data;

      const res = await agent.delete(`/api/transactions/${paid.shifts[0].transactionId}`);
      assert.equal(res.status, 409);
      assert.equal(await Transaction.countDocuments(), 1);
    });
  });

  describe("reopening and deleting", () => {
    it("reopening an owed shift makes it scheduled and no longer owed", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);

      const res = await agent.patch(`/api/work-shifts/${shift._id}/reopen`);
      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, "scheduled");
      assert.equal(res.body.data.paid, null);
      assert.equal(await Transaction.countDocuments(), 0);

      const pay = await agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: shift._id }] });
      assert.equal(pay.status, 409);
    });

    it("reopening a paid-later shift removes its income", async () => {
      const { agent } = await registerUser(app, "Pay");
      const shift = await owedShift(agent);
      await agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: shift._id }] });

      const res = await agent.patch(`/api/work-shifts/${shift._id}/reopen`);
      assert.equal(res.status, 200);
      assert.equal(res.body.data.paid, null);
      assert.equal(res.body.data.paidAt, null);
      assert.equal(await Transaction.countDocuments(), 0);
      assert.equal(await balanceOf(agent), 0);
    });

    it("deleting an owed shift removes it and touches no money", async () => {
      const { agent } = await registerUser(app, "Pay");
      await agent.post("/api/transactions").send({ type: "income", amount: 40, category: "Gift" });
      const shift = await owedShift(agent);

      const res = await agent.delete(`/api/work-shifts/${shift._id}`);
      assert.equal(res.status, 200);
      assert.equal(await WorkShift.countDocuments(), 0);
      assert.equal(await balanceOf(agent), 40);
    });
  });

  it("a completed shift saved before this change (no paid field) reads as not owed", async () => {
    const { agent, user } = await registerUser(app, "Pay");
    // Write an "old" document directly, without the new fields.
    const { insertedId } = await WorkShift.collection.insertOne({
      userId: new (require("mongoose").Types.ObjectId)(user.id),
      title: "Old",
      date: new Date("2026-01-05"),
      durationHours: 2,
      hourlyRate: 10,
      notes: "",
      status: "completed",
      transactionId: null,
      completedAt: new Date("2026-01-05"),
    });

    const [listed] = (await agent.get("/api/work-shifts")).body.data;
    assert.notEqual(listed.paid, false);

    const pay = await agent.post("/api/work-shifts/pay").send({ payments: [{ shiftId: String(insertedId) }] });
    assert.equal(pay.status, 409);
  });
});
