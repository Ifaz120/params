// Date-period helpers for pages that browse records by week or month
// (Balance first). Everything works on "YYYY-MM-DD" keys, so there are no
// time-zone surprises: a key is a calendar day, not a moment.

import { parseDay } from "./format";

export type PeriodMode = "week" | "month" | "all";

// Weeks start on Monday, the ISO 8601 international standard. Change this
// one number (0 = Sunday) to change every week on the page.
export const WEEK_STARTS_ON = 1;

export type DayRange = { start: string; end: string }; // both inclusive

export function toKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function addDays(key: string, days: number) {
  const date = parseDay(key);
  return toKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

export function startOfWeek(key: string) {
  const date = parseDay(key);
  const back = (date.getDay() - WEEK_STARTS_ON + 7) % 7;
  return addDays(key, -back);
}

export function startOfMonth(key: string) {
  const date = parseDay(key);
  return toKey(new Date(date.getFullYear(), date.getMonth(), 1));
}

// The range a mode shows around an anchor day; null for "all".
export function getRange(mode: PeriodMode, anchor: string): DayRange | null {
  if (mode === "week") {
    const start = startOfWeek(anchor);
    return { start, end: addDays(start, 6) };
  }

  if (mode === "month") {
    const first = parseDay(startOfMonth(anchor));
    return {
      start: toKey(first),
      end: toKey(new Date(first.getFullYear(), first.getMonth() + 1, 0)),
    };
  }

  return null;
}

// Move one period back (-1) or forward (+1).
export function shiftAnchor(mode: PeriodMode, anchor: string, direction: -1 | 1) {
  if (mode === "week") return addDays(startOfWeek(anchor), direction * 7);

  const first = parseDay(startOfMonth(anchor));
  return toKey(new Date(first.getFullYear(), first.getMonth() + direction, 1));
}

export function isInRange(key: string, range: DayRange | null) {
  if (!range) return true;
  return key >= range.start && key <= range.end;
}

export function daysIn(range: DayRange) {
  const days: string[] = [];
  for (let day = range.start; day <= range.end; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

// How many empty cells come before the first day of a range in a week-aligned grid.
export function leadingBlanks(key: string) {
  return (parseDay(key).getDay() - WEEK_STARTS_ON + 7) % 7;
}
