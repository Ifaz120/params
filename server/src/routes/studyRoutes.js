
const express = require("express");

const {
  createCourse,
  getCourses,
  updateCourse,
  deleteCourse,
  getRoutine,
  saveRoutine,
  updateRoutineEntry,
  deleteRoutineEntry,
  getRoutineOverride,
  saveRoutineOverride,
  deleteRoutineOverride,
  getEffectiveSchedule,
} = require("../controllers/studyController");

const router = express.Router();

// Courses
router.post("/courses", createCourse);
router.get("/courses", getCourses);
router.patch("/courses/:id", updateCourse);
router.delete("/courses/:id", deleteCourse);

// Weekly routines
router.get("/routines/:type", getRoutine);
router.put("/routines/:type", saveRoutine);

router.patch(
  "/routines/:type/entries/:entryId",
  updateRoutineEntry
);

router.delete(
  "/routines/:type/entries/:entryId",
  deleteRoutineEntry
);

// Date-specific overrides
router.get(
  "/routines/:type/overrides/:date",
  getRoutineOverride
);

router.put(
  "/routines/:type/overrides/:date",
  saveRoutineOverride
);

router.delete(
  "/routines/:type/overrides/:date",
  deleteRoutineOverride
);

router.get(
  "/routines/:type/schedule/:date",
  getEffectiveSchedule
);

module.exports = router;
