// Input validation for Courses and Tasks
// (src/validation/courseSchema.js and taskSchema.js).
const { startTestDb, clearDb, stopTestDb } = require("./helpers/testEnv");
const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { registerUser } = require("./helpers/api");

const app = require("../src/app");
const Course = require("../src/models/Course");
const Assignment = require("../src/models/Assignment");

const missingId = "000000000000000000000001";

describe("course validation", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("creates a course the way the client sends it", async () => {
    const { agent } = await registerUser(app, "CV");
    const res = await agent.post("/api/study/courses").send({
      name: "  Physics  ",
      code: "PHY101",
      credits: 3,
      instructor: "Dr. Rahman",
      description: "",
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.course.name, "Physics");
    assert.equal(res.body.course.credits, 3);
  });

  it("creates a course with only a name (credits left out)", async () => {
    const { agent } = await registerUser(app, "CV");
    const res = await agent.post("/api/study/courses").send({ name: "Maths", credits: undefined });
    assert.equal(res.status, 201);
    assert.equal(res.body.course.credits, null);
  });

  it("answers 400, not 500, for wrong types and limits", async () => {
    const { agent } = await registerUser(app, "CV");
    const bad = [
      {},
      { name: "" },
      { name: "   " },
      { name: { x: 1 } },
      { name: 5 },
      { name: ["Physics"] },
      { name: "x".repeat(101) },
      { name: "A", code: { x: 1 } },
      { name: "A", code: "x".repeat(31) },
      { name: "A", credits: "3" },
      { name: "A", credits: -1 },
      { name: "A", credits: 101 },
      { name: "A", credits: {} },
      { name: "A", instructor: 5 },
      { name: "A", instructor: "x".repeat(101) },
      { name: "A", description: { x: 1 } },
      { name: "A", description: "x".repeat(2001) },
    ];

    for (const body of bad) {
      const res = await agent.post("/api/study/courses").send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body).slice(0, 80)}, got ${res.status}`);
    }
    assert.equal(await Course.countDocuments(), 0);
    assert.equal((await agent.post("/api/study/courses")).status, 400);
  });

  it("drops unknown fields such as userId", async () => {
    const a = await registerUser(app, "Alice");
    const b = await registerUser(app, "Bob");

    const res = await a.agent.post("/api/study/courses").send({ name: "Physics", userId: b.user.id });
    assert.equal(res.status, 201);
    assert.equal(String(res.body.course.userId), String(a.user.id));
    assert.equal((await b.agent.get("/api/study/courses")).body.courses.length, 0);
  });

  it("updates part of a course and refuses bad values without changing it", async () => {
    const { agent } = await registerUser(app, "CV");
    const course = (await agent.post("/api/study/courses").send({ name: "Physics", credits: 3 })).body.course;
    const url = `/api/study/courses/${course._id}`;

    const ok = await agent.patch(url).send({ code: " PHY ", credits: null });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.course.code, "PHY");
    assert.equal(ok.body.course.credits, null);
    assert.equal(ok.body.course.name, "Physics");

    for (const body of [{ name: "" }, { name: { x: 1 } }, { name: 5 }, { credits: "abc" }, { description: 5 }]) {
      const res = await agent.patch(url).send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
    }
    assert.equal((await Course.findById(course._id)).name, "Physics");

    assert.equal((await agent.patch(url).send({})).status, 200);
  });

  it("answers 400 for a malformed id and 404 for an unknown one", async () => {
    const { agent } = await registerUser(app, "CV");
    assert.equal((await agent.patch("/api/study/courses/not-an-id").send({ name: "A" })).status, 400);
    assert.equal((await agent.delete("/api/study/courses/not-an-id")).status, 400);
    assert.equal((await agent.patch(`/api/study/courses/${missingId}`).send({ name: "A" })).status, 404);
    assert.equal((await agent.delete(`/api/study/courses/${missingId}`)).status, 404);
  });

  it("explains the problem in `message` and lists it in `errors`", async () => {
    const { agent } = await registerUser(app, "CV");
    const res = await agent.post("/api/study/courses").send({ name: "" });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, "Course name is required.");
    assert.equal(res.body.errors[0].field, "name");
  });
});

describe("task validation", () => {
  before(startTestDb);
  after(stopTestDb);
  beforeEach(clearDb);

  it("creates a task the way the Tasks page sends it", async () => {
    const { agent } = await registerUser(app, "TV");
    const res = await agent.post("/api/assignments").send({
      title: "  Essay  ",
      description: "",
      category: "personal",
      dueDate: "",
      priority: "medium",
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.assignment.title, "Essay");
    assert.equal(res.body.assignment.dueDate, "");
    assert.equal(res.body.assignment.courseId, null);
  });

  it("creates a task the way the Study page sends it (course, date)", async () => {
    const { agent } = await registerUser(app, "TV");
    const course = (await agent.post("/api/study/courses").send({ name: "Physics" })).body.course;

    const res = await agent.post("/api/assignments?category=academic").send({
      title: "Lab report",
      description: "Chapter 3",
      category: "academic",
      dueDate: "2026-03-10",
      priority: "high",
      courseId: course._id,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.assignment.dueDate, "2026-03-10");
    assert.equal(String(res.body.assignment.courseId), course._id);

    const noCourse = await agent.post("/api/assignments").send({ title: "Reading", courseId: null });
    assert.equal(noCourse.status, 201);
    const emptyCourse = await agent.post("/api/assignments").send({ title: "Reading 2", courseId: "" });
    assert.equal(emptyCourse.status, 201);
  });

  it("applies the defaults when only a title is given", async () => {
    const { agent } = await registerUser(app, "TV");
    const { assignment } = (await agent.post("/api/assignments").send({ title: "Quick" })).body;
    assert.equal(assignment.category, "academic");
    assert.equal(assignment.priority, "medium");
    assert.equal(assignment.status, "pending");
  });

  it("answers 400, not 500, for wrong types and limits", async () => {
    const { agent } = await registerUser(app, "TV");
    const bad = [
      {},
      { title: "" },
      { title: "  " },
      { title: { x: 1 } },
      { title: 5 },
      { title: "x".repeat(201) },
      { title: "ok", description: { x: 1 } },
      { title: "ok", description: 5 },
      { title: "ok", description: "x".repeat(2001) },
      { title: "ok", category: "nope" },
      { title: "ok", category: { x: 1 } },
      { title: "ok", priority: "urgent" },
      { title: "ok", dueDate: "nope" },
      { title: "ok", dueDate: "2026-02-30" },
      { title: "ok", dueDate: 20260310 },
      { title: "ok", dueDate: { x: 1 } },
      { title: "ok", courseId: "not-an-id" },
      { title: "ok", courseId: 5 },
      { title: "ok", courseId: { x: 1 } },
      { title: "ok", courseId: missingId },
    ];

    for (const body of bad) {
      const res = await agent.post("/api/assignments").send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body).slice(0, 80)}, got ${res.status}`);
    }
    assert.equal(await Assignment.countDocuments(), 0);
    assert.equal((await agent.post("/api/assignments")).status, 400);
  });

  it("refuses a course that belongs to someone else", async () => {
    const a = await registerUser(app, "Alice");
    const b = await registerUser(app, "Bob");
    const course = (await a.agent.post("/api/study/courses").send({ name: "Physics" })).body.course;

    const res = await b.agent.post("/api/assignments").send({ title: "Sneaky", courseId: course._id });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Invalid course.");
  });

  it("does not let a request set the owner or status on create", async () => {
    const a = await registerUser(app, "Alice");
    const b = await registerUser(app, "Bob");

    const res = await a.agent
      .post("/api/assignments")
      .send({ title: "Mine", userId: b.user.id, status: "completed" });

    assert.equal(res.status, 201);
    assert.equal(String(res.body.assignment.userId), String(a.user.id));
    assert.equal(res.body.assignment.status, "pending");
    assert.equal((await b.agent.get("/api/assignments")).body.count, 0);
  });

  it("updates part of a task, including status and clearing fields", async () => {
    const { agent } = await registerUser(app, "TV");
    const course = (await agent.post("/api/study/courses").send({ name: "Physics" })).body.course;
    const task = (
      await agent.post("/api/assignments").send({ title: "Essay", dueDate: "2026-03-10", courseId: course._id })
    ).body.assignment;
    const url = `/api/assignments/${task._id}`;

    const done = await agent.patch(url).send({ status: "completed" });
    assert.equal(done.status, 200);
    assert.equal(done.body.assignment.status, "completed");

    const cleared = await agent.patch(url).send({ dueDate: "", courseId: null, title: "  Essay 2  " });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.body.assignment.dueDate, "");
    assert.equal(cleared.body.assignment.courseId, null);
    assert.equal(cleared.body.assignment.title, "Essay 2");
  });

  it("an update refuses bad values without changing the task", async () => {
    const { agent } = await registerUser(app, "TV");
    const task = (await agent.post("/api/assignments").send({ title: "Essay", dueDate: "2026-03-10" })).body.assignment;
    const url = `/api/assignments/${task._id}`;

    for (const body of [
      {},
      { unknownOnly: 1 },
      { title: "" },
      { title: { x: 1 } },
      { description: { x: 1 } },
      { description: "x".repeat(2001) },
      { category: "nope" },
      { priority: "nope" },
      { status: "done" },
      { dueDate: "2026-02-30" },
      { dueDate: 5 },
      { courseId: "not-an-id" },
      { courseId: missingId },
    ]) {
      const res = await agent.patch(url).send(body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}, got ${res.status}`);
    }

    const stored = await Assignment.findById(task._id);
    assert.equal(stored.title, "Essay");
    assert.equal(stored.dueDate, "2026-03-10");
    assert.equal(stored.status, "pending");
  });

  it("an update cannot change the owner", async () => {
    const a = await registerUser(app, "Alice");
    const b = await registerUser(app, "Bob");
    const task = (await a.agent.post("/api/assignments").send({ title: "Mine" })).body.assignment;

    const res = await a.agent.patch(`/api/assignments/${task._id}`).send({ title: "Still mine", userId: b.user.id });
    assert.equal(res.status, 200);
    assert.equal(String((await Assignment.findById(task._id)).userId), String(a.user.id));
  });

  it("answers 400 for a malformed id and 404 for an unknown one", async () => {
    const { agent } = await registerUser(app, "TV");
    assert.equal((await agent.patch("/api/assignments/not-an-id").send({ title: "A" })).status, 400);
    assert.equal((await agent.patch(`/api/assignments/${missingId}`).send({ title: "A" })).status, 404);
  });

  it("explains the problem in `message` and lists it in `errors`", async () => {
    const { agent } = await registerUser(app, "TV");
    const res = await agent.post("/api/assignments").send({ title: "ok", dueDate: "tomorrow", priority: "urgent" });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(typeof res.body.message, "string");
    assert.deepEqual(res.body.errors.map((e) => e.field).sort(), ["dueDate", "priority"]);
  });
});
