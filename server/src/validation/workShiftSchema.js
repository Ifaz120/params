// Validation for POST /api/work-shifts and PATCH /api/work-shifts/:id.
//
// Completing a shift multiplies hours by rate to create an income
// Transaction, so both numbers are bounded here. The largest possible
// earnings (24 hours x 1,000,000) stay far below the Transaction maximum.
//
// `status`, `transactionId`, `completedAt` and `userId` are not listed, so a
// request cannot set them: only the complete/reopen routes change those.
const { z } = require("zod");
const { dateField, hasAtMostTwoDecimals } = require("./fields");

const MAX_HOURS = 24;
const MAX_HOURLY_RATE = 1_000_000;

const workShiftFields = {
  title: z
    .string("Shift title is required.")
    .trim()
    .min(1, "Shift title is required.")
    .max(100, "Shift title is too long (100 characters at most)."),
  date: dateField("Please provide a valid shift date."),
  durationHours: z
    .number("Please provide valid working hours.")
    .finite("Please provide valid working hours.")
    .min(0.1, "Working hours must be at least 0.1.")
    .max(MAX_HOURS, `A shift cannot be longer than ${MAX_HOURS} hours.`)
    .refine(hasAtMostTwoDecimals, "Working hours can have at most two decimal places."),
  hourlyRate: z
    .number("Please provide a valid hourly rate.")
    .finite("Please provide a valid hourly rate.")
    .min(0.01, "Hourly rate must be greater than zero.")
    .max(MAX_HOURLY_RATE, "Hourly rate is too large.")
    .refine(hasAtMostTwoDecimals, "Hourly rate can have at most two decimal places."),
  notes: z
    .string("Notes must be text.")
    .trim()
    .max(500, "Notes are too long (500 characters at most).")
    .optional(),
};

// Create: title, date, hours and rate are required; notes are optional.
const createWorkShiftSchema = z.object(workShiftFields);

// Update: any subset of the fields (the client sends all of them).
const updateWorkShiftSchema = z.object(workShiftFields).partial();

module.exports = { createWorkShiftSchema, updateWorkShiftSchema, MAX_HOURS, MAX_HOURLY_RATE };
