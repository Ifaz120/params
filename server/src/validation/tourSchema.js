// Validation for POST /api/account/tours (the product tour state).
// Body is either { tour: "balance" } (this page's tour was finished or
// skipped) or { all: true } ("Skip all tours"). Anything else is rejected,
// so only these fixed names can ever be stored.
const { z } = require("zod");

const TOUR_NAMES = ["home", "study", "tasks", "balance", "calendar", "work"];

const tourSchema = z.union([
  z.object({ tour: z.enum(TOUR_NAMES) }).strict(),
  z.object({ all: z.literal(true) }).strict(),
]);

module.exports = { tourSchema, TOUR_NAMES };
