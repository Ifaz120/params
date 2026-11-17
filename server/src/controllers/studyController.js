
const mongoose = require("mongoose");

const Course = require("../models/Course");
const Routine = require("../models/Routine");
const RoutineOverride = require("../models/RoutineOverride");
const {
  createCourseSchema,
  updateCourseSchema,
} = require("../validation/courseSchema");
const { sendValidationError } = require("../validation/validate");

// ---------- Helpers ----------

const isValidTime = (time) =>
  typeof time === "string" &&
  /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

const validateTimes = (startTime = "", endTime = "") => {
  if (!startTime && !endTime) return true;

  if (!startTime || !endTime) return false;

  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    return false;
  }

  return startTime < endTime;
};

const validateCourseOwnership = async (courseId, userId) => {
  if (!courseId) return true;

  if (!mongoose.isValidObjectId(courseId)) return false;

  const course = await Course.findOne({
    _id: courseId,
    userId,
  });

  return Boolean(course);
};

const validateRoutineEntries = async (entries, userId) => {
  if (!Array.isArray(entries)) return "Entries must be an array.";

  for (const entry of entries) {
    if (!entry.title?.trim()) {
      return "Every routine entry needs a title.";
    }

    if (
      !Number.isInteger(entry.dayOfWeek) ||
      entry.dayOfWeek < 0 ||
      entry.dayOfWeek > 6
    ) {
      return "Invalid day of week. Use 0 (Sunday) to 6 (Saturday).";
    }

    if (!validateTimes(entry.startTime, entry.endTime)) {
      return "Provide both valid start and end times, with end time later than start time.";
    }

    if (!(await validateCourseOwnership(entry.courseId, userId))) {
      return "One or more selected courses are invalid.";
    }
  }

  return null;
};

const validateOverrideEntries = async (entries, userId) => {
  if (!Array.isArray(entries)) return "Entries must be an array.";

  for (const entry of entries) {
    if (!entry.title?.trim()) {
      return "Every routine entry needs a title.";
    }

    if (!validateTimes(entry.startTime, entry.endTime)) {
      return "Provide both valid start and end times, with end time later than start time.";
    }

    if (!(await validateCourseOwnership(entry.courseId, userId))) {
      return "One or more selected courses are invalid.";
    }
  }

  return null;
};

const validRoutineType = (type) =>
  ["academic", "personal"].includes(type);

const validDateKey = (date) =>
  typeof date === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(date) &&
  !Number.isNaN(Date.parse(`${date}T12:00:00`)) &&
  new Date(`${date}T12:00:00`).toISOString().slice(0, 10) === date;

// ---------- Courses ----------

// Reject malformed ids with a clear 400 instead of a server error.
const rejectInvalidCourseId = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ success: false, message: "Invalid course id." });
    return true;
  }
  return false;
};

// POST /api/study/courses
const createCourse = async (req, res) => {
  try {
    const parsed = createCourseSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const { name, code, credits, instructor, description } = parsed.data;

    const course = await Course.create({
      userId: req.user.id,
      name,
      code,
      credits,
      instructor,
      description,
    });

    return res.status(201).json({
      success: true,
      message: "Course created successfully.",
      course,
    });
  } catch (error) {
    console.error("Create course error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create course.",
    });
  }
};

// GET /api/study/courses
const getCourses = async (req, res) => {
  try {
    const courses = await Course.find({
      userId: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      courses,
    });
  } catch (error) {
    console.error("Get courses error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve courses.",
    });
  }
};

// PATCH /api/study/courses/:id
const updateCourse = async (req, res) => {
  try {
    if (rejectInvalidCourseId(req, res)) return;

    const parsed = updateCourseSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const updates = parsed.data;

    const course = await Course.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course updated successfully.",
      course,
    });
  } catch (error) {
    console.error("Update course error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update course.",
    });
  }
};

// DELETE /api/study/courses/:id
const deleteCourse = async (req, res) => {
  try {
    if (rejectInvalidCourseId(req, res)) return;

    const course = await Course.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course deleted successfully.",
    });
  } catch (error) {
    console.error("Delete course error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete course.",
    });
  }
};

// ---------- Weekly Routines ----------

// GET /api/study/routines/:type
const getRoutine = async (req, res) => {
  try {
    const { type } = req.params;

    if (!validRoutineType(type)) {
      return res.status(400).json({
        success: false,
        message: "Routine type must be academic or personal.",
      });
    }

    const routine = await Routine.findOne({
      userId: req.user.id,
      type,
    }).populate("entries.courseId", "name code");

    return res.status(200).json({
      success: true,
      routine,
    });
  } catch (error) {
    console.error("Get routine error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve routine.",
    });
  }
};

// PUT /api/study/routines/:type
// Replaces the complete weekly routine for this type.
const saveRoutine = async (req, res) => {
  try {
    const { type } = req.params;
    const { entries } = req.body;

    if (!validRoutineType(type)) {
      return res.status(400).json({
        success: false,
        message: "Routine type must be academic or personal.",
      });
    }

    const validationError = await validateRoutineEntries(
      entries,
      req.user.id
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const routine = await Routine.findOneAndUpdate(
      {
        userId: req.user.id,
        type,
      },
      {
        $set: { entries },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).populate("entries.courseId", "name code");

    return res.status(200).json({
      success: true,
      message: "Routine saved successfully.",
      routine,
    });
  } catch (error) {
    console.error("Save routine error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save routine.",
    });
  }
};

// PATCH /api/study/routines/:type/entries/:entryId
const updateRoutineEntry = async (req, res) => {
  try {
    const { type, entryId } = req.params;

    if (!validRoutineType(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid routine type.",
      });
    }

    if (!mongoose.isValidObjectId(entryId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid routine entry ID.",
      });
    }

    const routine = await Routine.findOne({
      userId: req.user.id,
      type,
    });

    if (!routine) {
      return res.status(404).json({
        success: false,
        message: "Routine not found.",
      });
    }

    const entry = routine.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Routine entry not found.",
      });
    }

    const allowedFields = [
      "title",
      "courseId",
      "dayOfWeek",
      "startTime",
      "endTime",
      "notes",
    ];

    const updatedEntry = {
      ...entry.toObject(),
      ...Object.fromEntries(
        allowedFields
          .filter((field) => req.body[field] !== undefined)
          .map((field) => [field, req.body[field]])
      ),
    };

    if (!updatedEntry.title?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Entry title is required.",
      });
    }

    if (
      !Number.isInteger(updatedEntry.dayOfWeek) ||
      updatedEntry.dayOfWeek < 0 ||
      updatedEntry.dayOfWeek > 6
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid day of week.",
      });
    }

    if (!validateTimes(updatedEntry.startTime, updatedEntry.endTime)) {
      return res.status(400).json({
        success: false,
        message: "Provide both valid times, with end time later than start time.",
      });
    }

    if (
      !(await validateCourseOwnership(
        updatedEntry.courseId,
        req.user.id
      ))
    ) {
      return res.status(400).json({
        success: false,
        message: "Selected course is invalid.",
      });
    }

    entry.set(updatedEntry);
    await routine.save();

    return res.status(200).json({
      success: true,
      message: "Routine entry updated successfully.",
      routine,
    });
  } catch (error) {
    console.error("Update routine entry error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update routine entry.",
    });
  }
};

// DELETE /api/study/routines/:type/entries/:entryId
const deleteRoutineEntry = async (req, res) => {
  try {
    const { type, entryId } = req.params;

    if (!validRoutineType(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid routine type.",
      });
    }

    const routine = await Routine.findOne({
      userId: req.user.id,
      type,
    });

    if (!routine) {
      return res.status(404).json({
        success: false,
        message: "Routine not found.",
      });
    }

    const entry = routine.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Routine entry not found.",
      });
    }

    entry.deleteOne();
    await routine.save();

    return res.status(200).json({
      success: true,
      message: "Routine entry deleted successfully.",
    });
  } catch (error) {
    console.error("Delete routine entry error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete routine entry.",
    });
  }
};

// ---------- Date Overrides ----------

// GET /api/study/routines/:type/overrides/:date
const getRoutineOverride = async (req, res) => {
  try {
    const { type, date } = req.params;

    if (!validRoutineType(type) || !validDateKey(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid routine type or date. Use YYYY-MM-DD.",
      });
    }

    const override = await RoutineOverride.findOne({
      userId: req.user.id,
      routineType: type,
      date,
    }).populate("entries.courseId", "name code");

    return res.status(200).json({
      success: true,
      override,
    });
  } catch (error) {
    console.error("Get routine override error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve routine override.",
    });
  }
};

// PUT /api/study/routines/:type/overrides/:date
const saveRoutineOverride = async (req, res) => {
  try {
    const { type, date } = req.params;
    const { entries } = req.body;

    if (!validRoutineType(type) || !validDateKey(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid routine type or date. Use YYYY-MM-DD.",
      });
    }

    const validationError = await validateOverrideEntries(
      entries,
      req.user.id
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const override = await RoutineOverride.findOneAndUpdate(
      {
        userId: req.user.id,
        routineType: type,
        date,
      },
      {
        $set: { entries },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).populate("entries.courseId", "name code");

    return res.status(200).json({
      success: true,
      message: "Date-specific routine saved successfully.",
      override,
    });
  } catch (error) {
    console.error("Save routine override error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save routine override.",
    });
  }
};

// DELETE /api/study/routines/:type/overrides/:date
const deleteRoutineOverride = async (req, res) => {
  try {
    const { type, date } = req.params;

    if (!validRoutineType(type) || !validDateKey(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid routine type or date. Use YYYY-MM-DD.",
      });
    }

    const override = await RoutineOverride.findOneAndDelete({
      userId: req.user.id,
      routineType: type,
      date,
    });

    if (!override) {
      return res.status(404).json({
        success: false,
        message: "No override found for this date.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Routine override removed. The weekly routine will apply again.",
    });
  } catch (error) {
    console.error("Delete routine override error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete routine override.",
    });
  }
};

const getEffectiveSchedule = async (req, res) => {
  try {
    const { type, date } = req.params;
    const userId = req.user.id;

    if (!validRoutineType(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid routine type.",
      });
    }

    if (!validDateKey(date)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date. Use YYYY-MM-DD.",
      });
    }

    // 1. Check for a date-specific override
    const override = await RoutineOverride.findOne({
      userId,
      routineType: type,
      date,
    }).populate("entries.courseId", "name code");

    if (override) {
      return res.status(200).json({
        success: true,
        source: "override",
        date,
        entries: override.entries,
      });
    }

    // 2. Calculate weekday using UTC to avoid timezone issues
    const [year, month, day] = date.split("-").map(Number);
    const dayOfWeek = new Date(
      Date.UTC(year, month - 1, day)
    ).getUTCDay();

    // 3. Get the weekly routine
    const routine = await Routine.findOne({
      userId,
      type,
    }).populate("entries.courseId", "name code");

    const entries = routine
      ? routine.entries.filter(
          (entry) => entry.dayOfWeek === dayOfWeek
        )
      : [];

    return res.status(200).json({
      success: true,
      source: "weekly",
      date,
      entries,
    });
  } catch (error) {
    console.error("Get effective schedule error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve schedule.",
    });
  }
};

module.exports = {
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
};
