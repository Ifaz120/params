// Validation for the Study routine routes:
//   PUT   /api/study/routines/:type                      (whole weekly routine)
//   PATCH /api/study/routines/:type/entries/:entryId     (one weekly entry)
//   PUT   /api/study/routines/:type/overrides/:date      (one-day override)
//
// Whether a `courseId` belongs to the logged-in user still needs the
// database, so the controller checks that after these schemas pass.
// Fields not listed here (userId, createdAt ...) are dropped, never stored.
const { z } = require("zod");

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const BAD_TIMES =
  "Provide both valid start and end times, with end time later than start time.";
const BAD_COURSE = "One or more selected courses are invalid.";

// "" means no time. Otherwise "HH:MM" (what <input type="time"> sends).
const timeField = (label) =>
  z
    .string(`${label} must be text like 09:30.`)
    .refine((value) => value === "" || TIME.test(value), BAD_TIMES);

// Both times empty is fine; otherwise both are needed and the end is later.
// Times are zero-padded "HH:MM", so comparing the strings compares the times.
function timesAreValid(startTime = "", endTime = "") {
  if (!startTime && !endTime) return true;
  if (!startTime || !endTime) return false;
  if (!TIME.test(startTime) || !TIME.test(endTime)) return false;
  return startTime < endTime;
}

// The client sends a course as an id string, or, when it re-sends entries it
// just loaded, as the populated course object `{ _id, name, code }`.
// Both become the plain id string; null and "" mean "no course" and become null.
// `undefined` (field left out) stays undefined.
const courseIdField = z
  .unknown()
  .transform((value, ctx) => {
    if (value === null || value === "") return null;
    const id =
      value && typeof value === "object" && !Array.isArray(value)
        ? value._id
        : value;
    if (typeof id !== "string" || !OBJECT_ID.test(id)) {
      ctx.addIssue({ code: "custom", message: BAD_COURSE });
      return z.NEVER;
    }
    return id;
  })
  .optional();

const idField = z
  .string("Invalid routine entry id.")
  .regex(OBJECT_ID, "Invalid routine entry id.");

const fields = {
  title: z
    .string("Every routine entry needs a title.")
    .trim()
    .min(1, "Every routine entry needs a title.")
    .max(100, "Entry title is too long (100 characters at most)."),
  dayOfWeek: z
    .number("Invalid day of week. Use 0 (Sunday) to 6 (Saturday).")
    .int("Invalid day of week. Use 0 (Sunday) to 6 (Saturday).")
    .min(0, "Invalid day of week. Use 0 (Sunday) to 6 (Saturday).")
    .max(6, "Invalid day of week. Use 0 (Sunday) to 6 (Saturday)."),
  startTime: timeField("Start time"),
  endTime: timeField("End time"),
  notes: z
    .string("Notes must be text.")
    .trim()
    .max(500, "Notes are too long (500 characters at most)."),
};

const checkTimes = (entry, ctx) => {
  if (!timesAreValid(entry.startTime, entry.endTime)) {
    ctx.addIssue({ code: "custom", message: BAD_TIMES, path: ["endTime"] });
  }
};

// An entry as the client sends it inside `entries`. `_id` is kept so that
// re-saving the routine does not change the ids of existing entries.
const routineEntrySchema = z
  .object({
    _id: idField.optional(),
    title: fields.title,
    dayOfWeek: fields.dayOfWeek,
    courseId: courseIdField,
    startTime: fields.startTime.default(""),
    endTime: fields.endTime.default(""),
    notes: fields.notes.default(""),
  })
  .superRefine(checkTimes);

// An override entry is the same without a day of the week.
const overrideEntrySchema = z
  .object({
    _id: idField.optional(),
    title: fields.title,
    courseId: courseIdField,
    startTime: fields.startTime.default(""),
    endTime: fields.endTime.default(""),
    notes: fields.notes.default(""),
  })
  .superRefine(checkTimes);

// Generous: 7 days of classes and activities is far below this.
const MAX_ENTRIES = 200;

const entriesField = (entrySchema) =>
  z
    .array(entrySchema, "Entries must be an array.")
    .max(MAX_ENTRIES, `Too many entries (${MAX_ENTRIES} at most).`);

const saveRoutineSchema = z.object(
  { entries: entriesField(routineEntrySchema) },
  "Entries must be an array."
);

const saveOverrideSchema = z.object(
  { entries: entriesField(overrideEntrySchema) },
  "Entries must be an array."
);

// PATCH: any subset of the fields. The controller merges them onto the stored
// entry and then re-checks the times of the merged result.
const updateRoutineEntrySchema = z.object({
  title: fields.title.optional(),
  dayOfWeek: fields.dayOfWeek.optional(),
  courseId: courseIdField,
  startTime: fields.startTime.optional(),
  endTime: fields.endTime.optional(),
  notes: fields.notes.optional(),
});

module.exports = {
  saveRoutineSchema,
  saveOverrideSchema,
  updateRoutineEntrySchema,
  timesAreValid,
};
