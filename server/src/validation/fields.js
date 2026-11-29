// Reusable Zod pieces shared by several schemas.
const { z } = require("zod");

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

// Only the formats the client sends are accepted: "YYYY-MM-DD" or a full ISO
// date-time with a time zone. Impossible days such as 2026-02-30 are refused
// instead of silently rolling over to 2 March (which `new Date()` would do).
function parseDate(value) {
  const dateOnly = DATE_ONLY.exec(value);
  if (dateOnly) {
    const [, year, month, day] = dateOnly.map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const roundTrips =
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;
    return roundTrips ? date : null;
  }

  if (DATE_TIME.test(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

// A string that becomes a real Date, or fails with `message`.
function dateField(message) {
  return z.string(message).transform((value, ctx) => {
    const date = parseDate(value);
    if (!date) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return date;
  });
}

// A "YYYY-MM-DD" string that is a real day, kept as a string. Tasks store
// their due date this way to avoid time-zone shifts. "" and null mean "no
// date" and become "".
function dateKeyField(message) {
  return z
    .string(message)
    .nullable()
    .transform((value, ctx) => {
      if (value === null || value === "") return "";
      if (!DATE_ONLY.test(value) || !parseDate(value)) {
        ctx.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return value;
    });
}

const hasAtMostTwoDecimals = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

module.exports = { dateField, dateKeyField, hasAtMostTwoDecimals };
