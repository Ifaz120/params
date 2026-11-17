// Validation for POST /api/transactions, written with Zod.
//
// Notes on the choices:
// - Fields not listed here (such as `userId`) are dropped, not rejected. The
//   controller only uses the parsed result, and the owner comes only from the
//   session (ADR 0004; tests/authorization.test.js keeps this behaviour).
// - `amount` must be a real number, not a string. Numbers with more than two
//   decimals are refused, because money has cents and extra decimals make the
//   floating-point rounding problem (roadmap, Known gaps) worse.
// - `date` is optional (the controller falls back to "now").
const { z } = require("zod");
const { dateField, hasAtMostTwoDecimals } = require("./fields");

const MAX_AMOUNT = 1_000_000_000;

const transactionSchema = z.object({
  type: z.enum(["income", "expense"], "Type must be income or expense."),
  amount: z
    .number("Please provide a valid amount.")
    .finite("Please provide a valid amount.")
    .positive("Amount must be greater than zero.")
    .max(MAX_AMOUNT, "Amount is too large.")
    .refine(hasAtMostTwoDecimals, "Amount can have at most two decimal places."),
  category: z
    .string("Category is required.")
    .trim()
    .min(1, "Category is required.")
    .max(50, "Category is too long (50 characters at most)."),
  description: z
    .string("Description must be text.")
    .trim()
    .max(200, "Description is too long (200 characters at most).")
    .optional(),
  date: dateField("Please provide a valid date.").optional(),
});

module.exports = { transactionSchema, MAX_AMOUNT };
