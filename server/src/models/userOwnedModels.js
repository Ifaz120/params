// Every collection whose documents belong to one user (they all have a
// `userId`). Data export and account deletion both walk this list, so a
// new model must be added here or a user's data would be left behind.
// tests/account.test.js fails if a model with a userId is missing.
const Course = require("./Course");
const Assignment = require("./Assignment");
const Routine = require("./Routine");
const RoutineOverride = require("./RoutineOverride");
const CalendarEvent = require("./CalendarEvent");
const Transaction = require("./Transaction");
const WorkShift = require("./WorkShift");

module.exports = [
  { name: "courses", model: Course },
  { name: "assignments", model: Assignment },
  { name: "routines", model: Routine },
  { name: "routineOverrides", model: RoutineOverride },
  { name: "calendarEvents", model: CalendarEvent },
  { name: "transactions", model: Transaction },
  { name: "workShifts", model: WorkShift },
];
