// Validation for POST /api/work-shifts and PATCH /api/work-shifts/:id.
//
// Completing a shift multiplies hours by rate to create an income
// Transaction, so both numbers are bounded here. The largest possible
// earnings (24 hours x 1,000,000) stay far below the Transaction maximum.
//
// `status`, `transactionId`, `completedAt`, `paid`, `paidAt` and `userId` are
// not listed, so a request cannot set them: only the complete, pay and
// reopen routes change those.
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

// Money actually received for a shift. It may differ from hours x rate (tax,
// tips, a correction), so the person can change it. Same rules as a
// Transaction amount, because it becomes one.
const MAX_PAYMENT = 1_000_000_000;
const paymentAmount = z
  .number("Please provide a valid amount.")
  .finite("Please provide a valid amount.")
  .positive("Amount must be greater than zero.")
  .max(MAX_PAYMENT, "Amount is too large.")
  .refine(hasAtMostTwoDecimals, "Amount can have at most two decimal places.");

// PATCH /api/work-shifts/:id/complete
//   { paid: true }  (or no body) = paid now: income is added, as before.
//                   `amount` and `paidOn` are optional (default: hours x rate,
//                   dated on the shift day).
//   { paid: false } = not paid yet: the shift becomes owed, no income yet.
// Older clients send no body, so `paid` defaults to true (the old behaviour).
const completeWorkShiftSchema = z
  .object({
    paid: z.boolean("Paid must be true or false.").default(true),
    amount: paymentAmount.optional(),
    paidOn: dateField("Please provide a valid payment date.").optional(),
  })
  .refine(
    (body) => body.paid || (body.amount === undefined && body.paidOn === undefined),
    { message: "An unpaid shift cannot have a payment amount or date.", path: ["paid"] }
  );

// POST /api/work-shifts/pay
//   { paidOn: "2026-03-14", payments: [{ shiftId, amount? }, ...] }
// Marks several owed shifts as paid at once (one payday usually covers a
// week or two of shifts). Each shift gets its own income Transaction.
const MAX_PAYMENTS_PER_REQUEST = 100;
const objectId = z
  .string("Please provide a valid shift id.")
  .regex(/^[0-9a-fA-F]{24}$/, "Please provide a valid shift id.");

const payWorkShiftsSchema = z.object({
  paidOn: dateField("Please provide a valid payment date.").optional(),
  payments: z
    .array(
      z.object({
        shiftId: objectId,
        amount: paymentAmount.optional(),
      }),
      "Please choose at least one shift."
    )
    .min(1, "Please choose at least one shift.")
    .max(
      MAX_PAYMENTS_PER_REQUEST,
      `You can mark at most ${MAX_PAYMENTS_PER_REQUEST} shifts as paid at once.`
    )
    .refine(
      (payments) => new Set(payments.map((p) => p.shiftId.toLowerCase())).size === payments.length,
      "The same shift was chosen twice."
    ),
});

module.exports = {
  createWorkShiftSchema,
  updateWorkShiftSchema,
  completeWorkShiftSchema,
  payWorkShiftsSchema,
  MAX_HOURS,
  MAX_HOURLY_RATE,
  MAX_PAYMENTS_PER_REQUEST,
};
