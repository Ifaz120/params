// Shared money, number and date formatting.
//
// Components get these through the `useFormatters()` hook (hooks/useFormatters.ts),
// which fills in the signed-in person's saved country, currency and timezone.
// Nothing here converts money: the currency is only a label (ADR 0006).
//
// Anything saved before the person chose a region keeps the old look:
// BDT and the Bangladeshi number style.

export const DEFAULT_LOCALE = "en-BD";
export const DEFAULT_CURRENCY = "BDT";

export type FormatPreferences = {
  // ISO 3166 country code ("BD") or "". Decides number and date style.
  country?: string;
  // ISO 4217 currency code ("BDT") or "".
  currency?: string;
  // IANA timezone ("Asia/Dhaka") or "" for the device's own timezone.
  timezone?: string;
};

// "en-" plus the country, e.g. "en-US" or "en-BD". An unknown country falls
// back to the default; the browser itself falls back to plain English for a
// region it has no data for.
export function localeFor(country?: string) {
  if (!country || !/^[A-Za-z]{2}$/.test(country)) return DEFAULT_LOCALE;

  try {
    return new Intl.Locale(`en-${country.toUpperCase()}`).toString();
  } catch {
    return DEFAULT_LOCALE;
  }
}

// Same for the currency: a code the browser rejects falls back to the default.
function validCurrency(currency?: string) {
  if (!currency) return DEFAULT_CURRENCY;

  try {
    new Intl.NumberFormat("en", { style: "currency", currency });
    return currency.toUpperCase();
  } catch {
    return DEFAULT_CURRENCY;
  }
}

function validTimeZone(timezone?: string) {
  if (!timezone) return undefined;

  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
    return timezone;
  } catch {
    return undefined;
  }
}

// ---------- Pure date helpers (do not depend on preferences) ----------

// Parses "YYYY-MM-DD" as a calendar day. A full ISO date-time at exactly
// midnight UTC is how the server stores a day picked in a date field
// ("2026-11-17T00:00:00.000Z"), so it also means that calendar day, whatever
// time zone the device is in. Any other date-time is a real moment and is
// read in the device's own time zone.
export function parseDay(date: string) {
  const dateOnly = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }

  const midnightUtc = date.match(/^(\d{4})-(\d{2})-(\d{2})T00:00:00(?:\.000)?Z$/);
  if (midnightUtc) {
    return new Date(Number(midnightUtc[1]), Number(midnightUtc[2]) - 1, Number(midnightUtc[3]));
  }

  return new Date(date);
}

function keyOf(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// Day key ("2026-11-17") for grouping; "" if the date is invalid.
export function dayKey(date: string) {
  const parsed = parseDay(date);
  if (Number.isNaN(parsed.getTime())) return "";

  return keyOf(parsed);
}

// A Date whose year, month, day, hour and minute (read with getFullYear(),
// getHours() and so on) show the wall clock of `timezone` right now. Use it
// for "what day is it" and "what time is it", never as a real moment.
// Without a (valid) timezone it is simply the current time.
export function wallClockNow(timezone?: string) {
  const now = new Date();
  const zone = validTimeZone(timezone);
  if (!zone) return now;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);

  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);

  return new Date(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
}

// ---------- Formatters bound to the person's preferences ----------

export function createFormatters(preferences: FormatPreferences = {}) {
  const locale = localeFor(preferences.country);
  const currency = validCurrency(preferences.currency);
  const timezone = validTimeZone(preferences.timezone);

  const moneyFormat = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  });
  const hoursFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });

  const now = () => wallClockNow(timezone);
  const todayKey = () => keyOf(now());

  function addDays(days: number) {
    const date = now();
    return keyOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
  }

  return {
    locale,
    currency,
    timezone,

    // The current wall clock in the person's timezone (see wallClockNow).
    now,
    todayKey,
    tomorrowKey: () => addDays(1),
    yesterdayKey: () => addDays(-1),

    formatMoney: (amount: number) => moneyFormat.format(amount),

    // "6 h", "7.5 h", "1,240 h".
    formatHours: (hours: number) => `${hoursFormat.format(hours)} h`,

    // "Today", "Yesterday", or "12 Nov" (with the year when it is not this year).
    formatDayLabel(date: string) {
      const parsed = parseDay(date);
      if (Number.isNaN(parsed.getTime())) return "Invalid date";

      const key = keyOf(parsed);
      if (key === todayKey()) return "Today";
      if (key === addDays(-1)) return "Yesterday";

      return parsed.toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        ...(parsed.getFullYear() !== now().getFullYear() ? { year: "numeric" } : {}),
      });
    },

    // "12 Nov" (never the year). For compact lists.
    formatShortDate(date: string) {
      const parsed = parseDay(date);
      if (Number.isNaN(parsed.getTime())) return "Invalid date";

      return parsed.toLocaleDateString(locale, { day: "numeric", month: "short" });
    },

    // "Tue, 18 Nov" (with the year when it is not this year). For shift and due dates.
    formatWeekdayDate(date: string) {
      const parsed = parseDay(date);
      if (Number.isNaN(parsed.getTime())) return "Invalid date";

      return parsed.toLocaleDateString(locale, {
        weekday: "short",
        day: "numeric",
        month: "short",
        ...(parsed.getFullYear() !== now().getFullYear() ? { year: "numeric" } : {}),
      });
    },

    // Calendar headings. `key` is "YYYY-MM-DD".
    formatLongDate: (key: string) =>
      parseDay(key).toLocaleDateString(locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    formatAgendaDate: (key: string) =>
      parseDay(key).toLocaleDateString(locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    formatMonth: (date: Date) =>
      date.toLocaleDateString(locale, { month: "long", year: "numeric" }),
  };
}

export type Formatters = ReturnType<typeof createFormatters>;
