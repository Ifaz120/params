// Input validation for weekly routines and one-day overrides
// (src/validation/routineSchema.js).
const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { registerUser } = require("./helpers/api");

const app = require("../src/app");
const Routine = require("../src/models/Routine");
const RoutineOverride = require("../src/models/RoutineOverride");

const entry = { title: "Lecture", dayOfWeek: 1, startTime: "09:00", endTime: "10:00" };
const weekly = "/api/study/routines/academic";
const overrideUrl = "/api/study/routines/academic/overrides/2026-11-20";

describe("weekly routine validation", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("saves entries the way the client sends them", async () => {
    const { agent } = await registerUser(app, "RV");
    const course = (await agent.post("/api/study/courses").send({ name: "Physics" })).body.course;

    const res = await agent.put(weekly).send({
      entries: [
        { ...entry, title: "  Lecture  ", courseId: course._id, notes: "Room 4" },
        { title: "Free time", dayOfWeek: 3, courseId: null, startTime: "", endTime: "", notes: "" },
        { title: "No optional fields", dayOfWeek: 0 },
      ],
    });

    assert.equal(res.status, 200);
    const saved = res.body.routine.entries;
    assert.equal(saved.length, 3);
    assert.equal(saved[0].title, "Lecture");
    assert.equal(saved[0].courseId._id, course._id);
    assert.equal(saved[1].courseId, null);
    assert.equal(saved[2].startTime, "");
  });

  it("accepts entries re-sent as loaded (populated course object and _id)", async () => {
    const { agent } = await registerUser(app, "RV");
    const course = (await agent.post("/api/study/courses").send({ name: "Physics" })).body.course;
    const first = await agent.put(weekly).send({ entries: [{ ...entry, courseId: course._id }] });
    const loaded = first.body.routine.entries[0];

    // This is what the Study page does when you add a second entry.
    const res = await agent.put(weekly).send({
      entries: [loaded, { title: "Lab", dayOfWeek: 2, courseId: null, startTime: "", endTime: "", notes: "" }],
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.routine.entries.length, 2);
    assert.equal(res.body.routine.entries[0]._id, loaded._id, "existing entry keeps its id");
    assert.equal(res.body.routine.entries[0].courseId._id, course._id);
  });

  it("answers 400, not 500, for malformed entries", async () => {
    const { agent } = await registerUser(app, "RV");
    const bad = [
      undefined,
      {},
      { entries: null },
      { entries: "x" },
      { entries: {} },
      { entries: [null] },
      { entries: ["x"] },
      { entries: [[]] },
      { entries: [5] },
      { entries: [{}] },
      { entries: [{ ...entry, title: { a: 1 } }] },
      { entries: [{ ...entry, title: ["x"] }] },
      { entries: [{ ...entry, title: 5 }] },
      { entries: [{ ...entry, title: "   " }] },
      { entries: [{ ...entry, dayOfWeek: "1" }] },
      { entries: [{ ...entry, dayOfWeek: 7 }] },
      { entries: [{ ...entry, dayOfWeek: -1 }] },
      { entries: [{ ...entry, dayOfWeek: 1.5 }] },
      { entries: [{ ...entry, dayOfWeek: null }] },
      { entries: [{ ...entry, startTime: 900 }] },
      { entries: [{ ...entry, startTime: { a: 1 } }] },
      { entries: [{ ...entry, startTime: "9am" }] },
      { entries: [{ ...entry, startTime: "25:00" }] },
      { entries: [{ ...entry, startTime: "09:00", endTime: "" }] },
      { entries: [{ ...entry, startTime: "", endTime: "10:00" }] },
      { entries: [{ ...entry, startTime: "10:00", endTime: "09:00" }] },
      { entries: [{ ...entry, startTime: "10:00", endTime: "10:00" }] },
      { entries: [{ ...entry, notes: 5 }] },
      { entries: [{ ...entry, notes: {} }] },
      { entries: [{ ...entry, courseId: 5 }] },
      { entries: [{ ...entry, courseId: "nope" }] },
      { entries: [{ ...entry, courseId: {} }] },
      { entries: [{ ...entry, courseId: [] }] },
      { entries: [{ ...entry, courseId: "000000000000000000000001" }] },
      { entries: [{ ...entry, _id: "nope" }] },
      { entries: [{ ...entry, _id: 5 }] },
    ];

    for (const body of bad) {
      const res = await agent.put(weekly).send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}, got ${res.status}`);
      assert.equal(res.body.success, false);
      assert.equal(typeof res.body.message, "string");
    }
  });

  it("enforces text limits", async () => {
    const { agent } = await registerUser(app, "RV");
    const tooLong = [
      { ...entry, title: "x".repeat(101) },
      { ...entry, notes: "x".repeat(501) },
    ];
    for (const e of tooLong) {
      const res = await agent.put(weekly).send({ entries: [e] });
      assert.equal(res.status, 400);
    }

    const ok = await agent
      .put(weekly)
      .send({ entries: [{ ...entry, title: "x".repeat(100), notes: "y".repeat(500) }] });
    assert.equal(ok.status, 200);

    const many = Array.from({ length: 201 }, () => entry);
    assert.equal((await agent.put(weekly).send({ entries: many })).status, 400);
  });

  it("an invalid save leaves the stored routine unchanged", async () => {
    const { agent } = await registerUser(app, "RV");
    await agent.put(weekly).send({ entries: [entry] });

    const res = await agent.put(weekly).send({ entries: [entry, { ...entry, dayOfWeek: 9 }] });
    assert.equal(res.status, 400);

    const stored = await Routine.findOne({ type: "academic" });
    assert.equal(stored.entries.length, 1);
  });

  it("an empty list clears the routine", async () => {
    const { agent } = await registerUser(app, "RV");
    await agent.put(weekly).send({ entries: [entry] });
    const res = await agent.put(weekly).send({ entries: [] });
    assert.equal(res.status, 200);
    assert.equal(res.body.routine.entries.length, 0);
  });

  it("drops unknown fields instead of storing them", async () => {
    const { agent, user } = await registerUser(app, "RV");
    const res = await agent.put(weekly).send({
      userId: "000000000000000000000001",
      entries: [{ ...entry, userId: "000000000000000000000001", hacked: true }],
    });
    assert.equal(res.status, 200);
    const stored = await Routine.findOne({ type: "academic" }).lean();
    assert.equal(stored.entries[0].hacked, undefined);
    assert.equal(String(stored.userId), String(user.id ?? user._id));
  });
});

describe("weekly routine entry update validation", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  async function setup() {
    const { agent } = await registerUser(app, "RV");
    const course = (await agent.post("/api/study/courses").send({ name: "Physics" })).body.course;
    const saved = await agent.put(weekly).send({ entries: [entry] });
    const url = `${weekly}/entries/${saved.body.routine.entries[0]._id}`;
    return { agent, course, url };
  }

  it("updates the way the client sends it", async () => {
    const { agent, course, url } = await setup();
    const res = await agent.patch(url).send({
      title: "Lab", courseId: course._id, dayOfWeek: 2, startTime: "11:00", endTime: "12:30", notes: "Bring coat",
    });
    assert.equal(res.status, 200);
    const updated = res.body.routine.entries[0];
    assert.equal(updated.title, "Lab");
    assert.equal(updated.dayOfWeek, 2);
    assert.equal(String(updated.courseId), course._id);
  });

  it("updates a single field and clears the course with null or empty", async () => {
    const { agent, course, url } = await setup();
    await agent.patch(url).send({ courseId: course._id });
    const one = await agent.patch(url).send({ notes: "Only notes" });
    assert.equal(one.status, 200);
    assert.equal(one.body.routine.entries[0].title, "Lecture");
    assert.equal(String(one.body.routine.entries[0].courseId), course._id);

    const cleared = await agent.patch(url).send({ courseId: "" });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.body.routine.entries[0].courseId, null);
  });

  it("answers 400, not 500, for wrong types and rules", async () => {
    const { agent, url } = await setup();
    const bad = [
      { title: 5 },
      { title: {} },
      { title: "   " },
      { title: "x".repeat(101) },
      { dayOfWeek: "1" },
      { dayOfWeek: 8 },
      { startTime: 5 },
      { startTime: "nope" },
      { startTime: "09:00", endTime: "" },
      { startTime: "11:00" }, // later than the stored end time 10:00
      { endTime: "08:00" }, // earlier than the stored start time 09:00
      { notes: 5 },
      { notes: "x".repeat(501) },
      { courseId: 5 },
      { courseId: "nope" },
      { courseId: "000000000000000000000001" },
    ];
    for (const body of bad) {
      const res = await agent.patch(url).send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}, got ${res.status}`);
    }
    const stored = await Routine.findOne({ type: "academic" });
    assert.equal(stored.entries[0].title, "Lecture");
  });
});

describe("routine override validation", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  const overrideEntry = { title: "Exam", startTime: "09:00", endTime: "11:00" };

  it("saves entries the way the client sends them", async () => {
    const { agent } = await registerUser(app, "RV");
    const course = (await agent.post("/api/study/courses").send({ name: "Physics" })).body.course;

    const res = await agent.put(overrideUrl).send({
      entries: [
        { ...overrideEntry, courseId: course._id, notes: "Hall B" },
        { title: "Review", courseId: null, startTime: "", endTime: "", notes: "" },
      ],
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.override.entries.length, 2);
    assert.equal(res.body.override.entries[0].courseId._id, course._id);
    assert.equal(res.body.override.entries[1].courseId, null);
  });

  it("accepts entries re-sent as loaded from the weekly schedule", async () => {
    const { agent } = await registerUser(app, "RV");
    await agent.put(weekly).send({ entries: [{ ...entry, dayOfWeek: 5 }] }); // 2026-11-20 is a Friday
    const schedule = await agent.get("/api/study/routines/academic/schedule/2026-11-20");
    assert.equal(schedule.body.entries.length, 1);

    // dayOfWeek and _id come along from the weekly entry; the override ignores dayOfWeek.
    const res = await agent.put(overrideUrl).send({ entries: schedule.body.entries });
    assert.equal(res.status, 200);
    assert.equal(res.body.override.entries[0].title, "Lecture");
    assert.equal(res.body.override.entries[0].dayOfWeek, undefined);
  });

  it("answers 400, not 500, for malformed entries", async () => {
    const { agent } = await registerUser(app, "RV");
    const bad = [
      undefined,
      {},
      { entries: null },
      { entries: "x" },
      { entries: [null] },
      { entries: ["x"] },
      { entries: [{}] },
      { entries: [{ ...overrideEntry, title: { a: 1 } }] },
      { entries: [{ ...overrideEntry, title: "   " }] },
      { entries: [{ ...overrideEntry, title: "x".repeat(101) }] },
      { entries: [{ ...overrideEntry, startTime: 5 }] },
      { entries: [{ ...overrideEntry, startTime: "bad" }] },
      { entries: [{ ...overrideEntry, endTime: "" }] },
      { entries: [{ ...overrideEntry, startTime: "12:00", endTime: "11:00" }] },
      { entries: [{ ...overrideEntry, notes: 5 }] },
      { entries: [{ ...overrideEntry, notes: "x".repeat(501) }] },
      { entries: [{ ...overrideEntry, courseId: 5 }] },
      { entries: [{ ...overrideEntry, courseId: "nope" }] },
      { entries: [{ ...overrideEntry, courseId: "000000000000000000000001" }] },
    ];

    for (const body of bad) {
      const res = await agent.put(overrideUrl).send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}, got ${res.status}`);
      assert.equal(res.body.success, false);
    }
    assert.equal(await RoutineOverride.countDocuments(), 0);
  });

  it("another user's course is refused", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const course = (await alice.agent.post("/api/study/courses").send({ name: "Physics" })).body.course;
    const res = await bob.agent.put(overrideUrl).send({ entries: [{ ...overrideEntry, courseId: course._id }] });
    assert.equal(res.status, 400);
  });
});
