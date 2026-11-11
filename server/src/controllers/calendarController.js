
const mongoose = require("mongoose");

const CalendarEvent = require("../models/CalendarEvent");
const WorkShift = require("../models/WorkShift");
const Assignment = require("../models/Assignment");
const Routine = require("../models/Routine");
const RoutineOverride = require("../models/RoutineOverride");

const isValidDate = (date) => {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return false;
  }

  const parsed = new Date(`${date}T12:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

const addDays = (date, days) => {
  const result = new Date(`${date}T12:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};

const getCalendarEvents = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Validate date range
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid startDate and endDate in YYYY-MM-DD format.",
      });
    }

    if (startDate > endDate) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be later than end date.",
      });
    }

    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${addDays(endDate, 1)}T00:00:00.000Z`);

    const userId = new mongoose.Types.ObjectId(req.user.id);

    // Fetch all sources in parallel
    const [
      independentEvents,
      workShifts,
      assignments,
      routines,
      overrides,
    ] = await Promise.all([
      CalendarEvent.find({
        userId,
        date: { $gte: startDate, $lte: endDate },
      }).lean(),

      WorkShift.find({
        userId,
        date: { $gte: start, $lt: end },
      }).lean(),

      Assignment.find({
        userId,
        dueDate: { $gte: startDate, $lte: endDate },
      }).lean(),

      Routine.find({ userId }).lean(),

      RoutineOverride.find({
        userId,
        date: { $gte: startDate, $lte: endDate },
      }).lean(),
    ]);

    const events = [];

    // 1. Independent calendar events
    for (const event of independentEvents) {
      events.push({
        id: event._id,
        relatedId: event._id,
        title: event.title,
        description: event.description,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        allDay: event.allDay,
        source: "calendar",
        category: event.category,
        color: event.color,
        status: null,
      });
    }

    // 2. Work shifts
    for (const shift of workShifts) {
      events.push({
        id: shift._id,
        relatedId: shift._id,
        title: shift.title,
        description: shift.notes,
        date: shift.date.toISOString().slice(0, 10),
        startTime: "",
        endTime: "",
        allDay: true,
        source: "work",
        category: "work",
        color: "success",
        status: shift.status,
        durationHours: shift.durationHours,
        hourlyRate: shift.hourlyRate,
      });
    }

    // 3. Assignments and tasks
    for (const assignment of assignments) {
      events.push({
        id: assignment._id,
        relatedId: assignment._id,
        title: assignment.title,
        description: assignment.description,
        date: assignment.dueDate,
        startTime: "",
        endTime: "",
        allDay: true,
        source: "assignment",
        category: assignment.category,
        color: "warning",
        status: assignment.status,
        priority: assignment.priority,
        courseId: assignment.courseId,
      });
    }

    // 4. Weekly routines and date overrides
    const overrideMap = new Map();

    for (const override of overrides) {
      overrideMap.set(
        `${override.routineType}:${override.date}`,
        override
      );
    }

    const routineTypes = ["academic", "personal"];

    const routineMap = new Map();

    for (const routine of routines) {
      routineMap.set(routine.type, routine);
    }

    // Iterate through each date in the requested range
    let currentDate = startDate;

    while (currentDate <= endDate) {
      const weekday = new Date(
        `${currentDate}T12:00:00.000Z`
      ).getUTCDay();

      for (const type of routineTypes) {
        const override = overrideMap.get(
          `${type}:${currentDate}`
        );

        let entries = [];

        if (override) {
          // An override replaces the weekly routine,
          // even if its entries array is empty.
          entries = override.entries;
        } else {
          const routine = routineMap.get(type);

          if (routine) {
            entries = routine.entries.filter(
              (entry) => entry.dayOfWeek === weekday
            );
          }
        }

        for (const entry of entries) {
          events.push({
            id: entry._id,
            relatedId: entry._id,
            title: entry.title,
            description: entry.notes,
            date: currentDate,
            startTime: entry.startTime,
            endTime: entry.endTime,
            allDay: !entry.startTime && !entry.endTime,
            source: "routine",
            category: type,
            color: type === "academic" ? "info" : "secondary",
            status: null,
            courseId: entry.courseId,
            routineType: type,
            scheduleSource: override ? "override" : "weekly",
          });
        }
      }

      currentDate = addDays(currentDate, 1);
    }

    // Sort by date, then time.
    events.sort((a, b) => {
      if (a.date !== b.date) {
        return a.date.localeCompare(b.date);
      }

      return (a.startTime || "").localeCompare(
        b.startTime || ""
      );
    });

    return res.status(200).json({
      success: true,
      count: events.length,
      range: {
        startDate,
        endDate,
      },
      events,
    });
  } catch (error) {
    console.error("Calendar fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch calendar events.",
    });
  }
};

module.exports = {
  getCalendarEvents,
};
