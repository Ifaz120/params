// Input validation for the Work routes (src/validation/workShiftSchema.js).
const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { registerUser } = require("./helpers/api");

const app = require("../src/app");
const WorkShift = require("../src/models/WorkShift");
const Transaction = require("../src/models/Transaction");

const shiftBody = { title: "Cafe", date: "2026-03-10", durationHours: 3, hourlyRate: 12.5, notes: "" };

describe("work shift validation", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("creates a shift and trims the text", async () => {
    const { agent } = await registerUser(app, "WV");
    const res = await agent
      .post("/api/work-shifts")
      .send({ ...shiftBody, title: "  Cafe  ", notes: "  Opening  " });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.title, "Cafe");
    assert.equal(res.body.data.notes, "Opening");
    assert.equal(res.body.data.date, "2026-03-10T00:00:00.000Z");
    assert.equal(res.body.data.status, "scheduled");
  });

  it("creates a shift without notes", async () => {
    const { agent } = await registerUser(app, "WV");
    const { notes, ...withoutNotes } = shiftBody;
    const res = await agent.post("/api/work-shifts").send(withoutNotes);
    assert.equal(res.status, 201);
    assert.equal(res.body.data.notes, "");
  });

  it("answers 400, not 500, for wrong types and impossible values", async () => {
    const { agent } = await registerUser(app, "WV");
    const bad = [
      { title: { x: 1 } },
      { title: ["Cafe"] },
      { title: 42 },
      { title: "x".repeat(101) },
      { notes: { x: 1 } },
      { notes: 42 },
      { notes: "x".repeat(501) },
      { date: "2026-02-30" },
      { date: "nope" },
      { date: 20260310 },
      { date: null },
      { durationHours: "3" },
      { durationHours: 0.05 },
      { durationHours: 24.5 },
      { durationHours: 1.234 },
      { durationHours: null },
      { hourlyRate: "12.5" },
      { hourlyRate: "0x10" },
      { hourlyRate: 12.345 },
      { hourlyRate: 1_000_001 },
      { hourlyRate: -1 },
      { hourlyRate: null },
    ];

    for (const overrides of bad) {
      const res = await agent.post("/api/work-shifts").send({ ...shiftBody, ...overrides });
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(overrides)}, got ${res.status}`);
    }
    assert.equal(await WorkShift.countDocuments(), 0);
  });

  it("answers 400 for missing fields and for a missing body", async () => {
    const { agent } = await registerUser(app, "WV");

    for (const field of ["title", "date", "durationHours", "hourlyRate"]) {
      const body = { ...shiftBody };
      delete body[field];
      const res = await agent.post("/api/work-shifts").send(body);
      assert.equal(res.status, 400, `expected 400 without ${field}`);
    }

    assert.equal((await agent.post("/api/work-shifts")).status, 400);
  });

  it("accepts the edge values", async () => {
    const { agent } = await registerUser(app, "WV");
    for (const overrides of [
      { durationHours: 0.1, hourlyRate: 0.01 },
      { durationHours: 24, hourlyRate: 1_000_000 },
      { durationHours: 7.5, hourlyRate: 19.99 },
    ]) {
      const res = await agent.post("/api/work-shifts").send({ ...shiftBody, ...overrides });
      assert.equal(res.status, 201, `expected 201 for ${JSON.stringify(overrides)}`);
    }
  });

  it("the largest allowed shift can still be completed", async () => {
    const { agent } = await registerUser(app, "WV");
    const shift = (
      await agent.post("/api/work-shifts").send({ ...shiftBody, durationHours: 24, hourlyRate: 1_000_000 })
    ).body.data;

    const res = await agent.patch(`/api/work-shifts/${shift._id}/complete`);
    assert.equal(res.status, 200);
    assert.equal((await Transaction.findOne()).amount, 24_000_000);
  });

  it("ignores fields a client must not set (userId, status, transactionId)", async () => {
    const a = await registerUser(app, "Alice");
    const b = await registerUser(app, "Bob");

    const res = await a.agent.post("/api/work-shifts").send({
      ...shiftBody,
      userId: b.user.id,
      status: "completed",
      transactionId: "000000000000000000000000",
      completedAt: "2026-01-01",
    });

    assert.equal(res.status, 201);
    assert.equal(String(res.body.data.userId), String(a.user.id));
    assert.equal(res.body.data.status, "scheduled");
    assert.equal(res.body.data.transactionId, null);
    assert.equal(res.body.data.completedAt, null);
    assert.equal((await b.agent.get("/api/work-shifts")).body.count, 0);
  });

  it("updates part of a shift and refuses bad values without changing it", async () => {
    const { agent } = await registerUser(app, "WV");
    const shift = (await agent.post("/api/work-shifts").send(shiftBody)).body.data;
    const url = `/api/work-shifts/${shift._id}`;

    const ok = await agent.patch(url).send({ hourlyRate: 20, notes: " Closing " });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.hourlyRate, 20);
    assert.equal(ok.body.data.notes, "Closing");
    assert.equal(ok.body.data.title, "Cafe");

    for (const body of [
      { title: "" },
      { title: { x: 1 } },
      { date: "2026-02-30" },
      { durationHours: 25 },
      { hourlyRate: "abc" },
      { notes: 5 },
    ]) {
      const res = await agent.patch(url).send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
    }

    const after = await WorkShift.findById(shift._id);
    assert.equal(after.hourlyRate, 20);
    assert.equal(after.title, "Cafe");
  });

  it("an update cannot change status, owner or link", async () => {
    const { agent } = await registerUser(app, "WV");
    const shift = (await agent.post("/api/work-shifts").send(shiftBody)).body.data;

    const res = await agent
      .patch(`/api/work-shifts/${shift._id}`)
      .send({ status: "completed", transactionId: "000000000000000000000000", userId: "000000000000000000000000" });

    assert.equal(res.status, 200);
    const stored = await WorkShift.findById(shift._id);
    assert.equal(stored.status, "scheduled");
    assert.equal(stored.transactionId, null);
    assert.equal(String(stored.userId), String(shift.userId));
  });

  it("explains the first problem in `message` and lists all in `errors`", async () => {
    const { agent } = await registerUser(app, "WV");
    const res = await agent
      .post("/api/work-shifts")
      .send({ ...shiftBody, durationHours: 99, hourlyRate: -1 });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(typeof res.body.message, "string");
    assert.deepEqual(res.body.errors.map((e) => e.field).sort(), ["durationHours", "hourlyRate"]);
  });
});
