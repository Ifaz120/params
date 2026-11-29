// Deleting a course must not leave its id behind on the user's assignments,
// routine entries or one-day overrides, and must never touch anyone else's.
const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { registerUser } = require("./helpers/api");

const app = require("../src/app");
const Course = require("../src/models/Course");
const Assignment = require("../src/models/Assignment");
const Routine = require("../src/models/Routine");
const RoutineOverride = require("../src/models/RoutineOverride");

const weekly = "/api/study/routines/academic";
const day = "2026-03-02";
const override = `${weekly}/overrides/${day}`;

// One course used by an assignment, a weekly entry and a one-day override.
async function setUp(agent, name = "Physics") {
  const course = (await agent.post("/api/study/courses").send({ name })).body.course;
  const assignment = (
    await agent.post("/api/assignments").send({ title: "Lab report", courseId: course._id })
  ).body;
  await agent.put(weekly).send({
    entries: [
      { title: "Lecture", dayOfWeek: 1, courseId: course._id },
      { title: "Gym", dayOfWeek: 2 },
    ],
  });
  await agent.put(override).send({ entries: [{ title: "Extra class", courseId: course._id }] });
  return { course, assignment };
}

describe("deleting a course", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("clears the course from assignments, routine entries and overrides", async () => {
    const { agent } = await registerUser(app, "Alice");
    const { course } = await setUp(agent);

    const res = await agent.delete(`/api/study/courses/${course._id}`);
    assert.equal(res.status, 200);

    assert.equal(await Course.countDocuments(), 0);

    const assignment = await Assignment.findOne();
    assert.equal(assignment.courseId, null);
    assert.equal(assignment.title, "Lab report"); // the assignment itself stays

    const routine = await Routine.findOne();
    assert.equal(routine.entries.length, 2); // no entry is removed
    assert.equal(routine.entries.find((e) => e.title === "Lecture").courseId, null);
    assert.equal(routine.entries.find((e) => e.title === "Gym").courseId, null);

    const over = await RoutineOverride.findOne();
    assert.equal(over.entries.length, 1);
    assert.equal(over.entries[0].courseId, null);
  });

  it("leaves another course and another user's data untouched", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const mine = await setUp(alice.agent, "Physics");
    const other = (await alice.agent.post("/api/study/courses").send({ name: "Maths" })).body.course;
    await alice.agent.post("/api/assignments").send({ title: "Quiz", courseId: other._id });
    await setUp(bob.agent, "Biology");

    const res = await alice.agent.delete(`/api/study/courses/${mine.course._id}`);
    assert.equal(res.status, 200);

    // Alice's other course is still linked.
    const quiz = await Assignment.findOne({ title: "Quiz" });
    assert.equal(String(quiz.courseId), other._id);

    // Bob's course, assignment, routine and override still point at his course.
    const bobCourse = await Course.findOne({ name: "Biology" });
    assert.ok(bobCourse);
    const bobAssignment = await Assignment.findOne({ userId: bob.user._id });
    assert.equal(String(bobAssignment.courseId), String(bobCourse._id));
    const bobRoutine = await Routine.findOne({ userId: bob.user._id });
    assert.equal(
      String(bobRoutine.entries.find((e) => e.title === "Lecture").courseId),
      String(bobCourse._id)
    );
    const bobOver = await RoutineOverride.findOne({ userId: bob.user._id });
    assert.equal(String(bobOver.entries[0].courseId), String(bobCourse._id));
  });

  it("deletes a course nothing refers to, and still answers 404 for a missing one", async () => {
    const { agent } = await registerUser(app, "Alice");
    const course = (await agent.post("/api/study/courses").send({ name: "Art" })).body.course;
    assert.equal((await agent.delete(`/api/study/courses/${course._id}`)).status, 200);
    assert.equal((await agent.delete(`/api/study/courses/${course._id}`)).status, 404);
  });

  it("does nothing to another user's course (404) and keeps its links", async () => {
    const alice = await registerUser(app, "Alice");
    const bob = await registerUser(app, "Bob");
    const { course } = await setUp(bob.agent, "Biology");

    const res = await alice.agent.delete(`/api/study/courses/${course._id}`);
    assert.equal(res.status, 404);
    assert.equal(await Course.countDocuments(), 1);
    assert.equal(String((await Assignment.findOne()).courseId), course._id);
  });
});
