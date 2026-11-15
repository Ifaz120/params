// User data isolation: one user must never be able to see, change or
// delete another user's records. Each resource is tested the same way:
//   1. Alice creates a record.
//   2. Bob cannot see it in his list.
//   3. Bob cannot update or delete it by its id (404, not 200/403).
//   4. The record is still intact for Alice afterwards.
const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { registerUser } = require("./helpers/api");

const app = require("../src/app");

const resources = [
  {
    name: "transactions",
    base: "/api/transactions",
    create: { type: "expense", amount: 12.5, category: "Food" },
    pick: (b) => b.data,
    list: (b) => b.data,
    update: null, // there is no update route for transactions
  },
  {
    name: "work shifts",
    base: "/api/work-shifts",
    create: { title: "Cafe", date: "2026-03-10", durationHours: 4, hourlyRate: 10 },
    pick: (b) => b.data,
    list: (b) => b.data,
    update: { title: "Hijacked" },
  },
  {
    name: "tasks",
    base: "/api/assignments",
    create: { title: "Essay" },
    pick: (b) => b.assignment,
    list: (b) => b.assignments,
    update: { title: "Hijacked" },
  },
  {
    name: "courses",
    base: "/api/study/courses",
    create: { name: "Physics" },
    pick: (b) => b.course,
    list: (b) => b.courses,
    update: { name: "Hijacked" },
  },
  {
    name: "calendar events",
    base: "/api/calendar-events",
    create: { title: "Dentist", date: "2026-03-10" },
    pick: (b) => b.event,
    list: (b) => b.events,
    update: { title: "Hijacked" },
  },
];

describe("user data isolation", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  for (const r of resources) {
    describe(r.name, () => {
      it("is not visible to another user", async () => {
        const alice = await registerUser(app, "Alice");
        const bob = await registerUser(app, "Bob");

        const created = await alice.agent.post(r.base).send(r.create);
        assert.equal(created.status, 201);

        const bobList = await bob.agent.get(r.base);
        assert.equal(bobList.status, 200);
        assert.equal(r.list(bobList.body).length, 0);

        const aliceList = await alice.agent.get(r.base);
        assert.equal(r.list(aliceList.body).length, 1);
      });

      if (r.update) {
        it("cannot be updated by another user", async () => {
          const alice = await registerUser(app, "Alice");
          const bob = await registerUser(app, "Bob");
          const id = r.pick((await alice.agent.post(r.base).send(r.create)).body)._id;

          const res = await bob.agent.patch(`${r.base}/${id}`).send(r.update);
          assert.equal(res.status, 404);

          const after = r.list((await alice.agent.get(r.base)).body)[0];
          const changed = Object.keys(r.update).some((k) => after[k] === r.update[k]);
          assert.equal(changed, false, "Alice's record was changed by Bob");
        });
      }

      it("cannot be deleted by another user", async () => {
        const alice = await registerUser(app, "Alice");
        const bob = await registerUser(app, "Bob");
        const id = r.pick((await alice.agent.post(r.base).send(r.create)).body)._id;

        const res = await bob.agent.delete(`${r.base}/${id}`);
        assert.equal(res.status, 404);

        const aliceList = await alice.agent.get(r.base);
        assert.equal(r.list(aliceList.body).length, 1, "Alice's record was deleted by Bob");
      });
    });
  }

  it("a user cannot attach someone else's course to their own task", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const course = (await alice.agent.post("/api/study/courses").send({ name: "Physics" })).body.course;

    const create = await bob.agent
      .post("/api/assignments")
      .send({ title: "Sneaky", courseId: course._id });
    assert.equal(create.status, 400);

    const own = (await bob.agent.post("/api/assignments").send({ title: "Own" })).body.assignment;
    const update = await bob.agent
      .patch(`/api/assignments/${own._id}`)
      .send({ courseId: course._id });
    assert.equal(update.status, 400);
  });

  it("a user cannot use someone else's course in a routine", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const course = (await alice.agent.post("/api/study/courses").send({ name: "Physics" })).body.course;

    const res = await bob.agent.put("/api/study/routines/academic").send({
      entries: [{ title: "Lecture", dayOfWeek: 1, startTime: "09:00", endTime: "10:00", courseId: course._id }],
    });
    assert.equal(res.status, 400);
  });

  it("weekly routines are private to each user", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");

    await alice.agent.put("/api/study/routines/personal").send({
      entries: [{ title: "Gym", dayOfWeek: 2, startTime: "18:00", endTime: "19:00" }],
    });

    const bobRoutine = await bob.agent.get("/api/study/routines/personal");
    assert.equal(bobRoutine.status, 200);
    const entries = bobRoutine.body.routine?.entries ?? [];
    assert.equal(entries.length, 0);
  });

  it("the balance summary only counts the user's own transactions", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");

    await alice.agent.post("/api/transactions").send({ type: "income", amount: 100, category: "Gift" });
    await bob.agent.post("/api/transactions").send({ type: "income", amount: 7, category: "Gift" });

    const a = (await alice.agent.get("/api/transactions/summary")).body.data;
    const b = (await bob.agent.get("/api/transactions/summary")).body.data;
    assert.equal(a.balance, 100);
    assert.equal(b.balance, 7);
  });

  it("the calendar view only shows the user's own items", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");

    await alice.agent.post("/api/calendar-events").send({ title: "Private", date: "2026-03-10" });
    await alice.agent.post("/api/assignments").send({ title: "Private task", dueDate: "2026-03-10" });
    await alice.agent.post("/api/work-shifts").send({
      title: "Private shift", date: "2026-03-10", durationHours: 2, hourlyRate: 10,
    });

    const aliceView = await alice.agent.get("/api/calendar?startDate=2026-03-01&endDate=2026-03-31");
    assert.ok(aliceView.body.events.length >= 3);

    const bobView = await bob.agent.get("/api/calendar?startDate=2026-03-01&endDate=2026-03-31");
    assert.equal(bobView.status, 200);
    assert.equal(bobView.body.events.length, 0);
  });

  it("a user cannot complete someone else's work shift", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const shift = (await alice.agent.post("/api/work-shifts").send({
      title: "Cafe", date: "2026-03-10", durationHours: 4, hourlyRate: 10,
    })).body.data;

    const res = await bob.agent.patch(`/api/work-shifts/${shift._id}/complete`);
    assert.equal(res.status, 404);

    const bobBalance = (await bob.agent.get("/api/transactions/summary")).body.data;
    assert.equal(bobBalance.balance, 0);
    const aliceShifts = (await alice.agent.get("/api/work-shifts")).body.data;
    assert.equal(aliceShifts[0].status, "scheduled");
  });
});
