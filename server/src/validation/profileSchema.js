// Validation for PATCH /api/account/profile, written with Zod.
// `.strict()` rejects any field not listed here, so a request can never
// sneak in `email`, `googleId`, `tokenVersion` and so on.
const { z } = require("zod");

const CURRENCIES = new Set(Intl.supportedValuesOf("currency"));
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

// Returns the canonical timezone name, or null if it is not a real one.
// Intl is the source of truth, so no list has to be kept by hand.
function canonicalTimezone(value) {
  if (!/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(value)) return null;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

function isRealCountry(code) {
  try {
    const name = regionNames.of(code);
    return Boolean(name) && name !== code && name !== "Unknown Region";
  } catch {
    return false;
  }
}

const profileSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(60, "Name is too long"),
    country: z
      .string()
      .regex(/^[A-Z]{2}$/, "Use a 2-letter country code")
      .refine(isRealCountry, "Unknown country"),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code")
      .refine((code) => CURRENCIES.has(code), "Unknown currency"),
    timezone: z
      .string()
      .max(64)
      .transform((value, ctx) => {
        const canonical = canonicalTimezone(value);
        if (!canonical) {
          ctx.addIssue({ code: "custom", message: "Unknown timezone" });
          return z.NEVER;
        }
        return canonical;
      }),
    avatar: z.enum(["photo", "initials"]),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Nothing to update");

module.exports = { profileSchema };
