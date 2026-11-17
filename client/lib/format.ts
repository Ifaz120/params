// Shared money and date formatting. Currency and locale are still fixed here
// (BDT, en-BD); adopting the saved profile currency/timezone later means
// changing this one file (see docs/roadmap.md, "Known gaps").

const LOCALE = "en-BD";
const CURRENCY = "BDT";

export function formatMoney(amount: number) {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Parses "YYYY-MM-DD" as a local day, anything else as a normal date.
export function parseDay(date: string) {
  const dateOnly = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  return dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(date);
}

// Local-day key ("2026-11-17") for grouping; "" if the date is invalid.
export function dayKey(date: string) {
  const parsed = parseDay(date);
  if (Number.isNaN(parsed.getTime())) return "";

  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

// "Today", "Yesterday", or "12 Nov" (with the year when it is not this year).
export function formatDayLabel(date: string) {
  const parsed = parseDay(date);
  if (Number.isNaN(parsed.getTime())) return "Invalid date";

  const key = dayKey(date);
  const now = new Date();
  const todayKey = dayKey(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
  );
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = dayKey(
    `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`
  );

  if (key === todayKey) return "Today";
  if (key === yesterdayKey) return "Yesterday";

  return parsed.toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "short",
    ...(parsed.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
  });
}

// "Tue, 18 Nov" (with the year when it is not this year). For shift dates.
export function formatWeekdayDate(date: string) {
  const parsed = parseDay(date);
  if (Number.isNaN(parsed.getTime())) return "Invalid date";

  return parsed.toLocaleDateString(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(parsed.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}),
  });
}

// "6 h", "7.5 h", "1,240 h".
export function formatHours(hours: number) {
  return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(hours)} h`;
}
