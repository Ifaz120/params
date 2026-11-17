// Types and helpers for the Calendar page. UI lives in `_components/`.

export type CalendarEvent = {
  id: string;
  _id?: string;
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  category?: string;
  color?: string;
  source: "calendar" | "work" | "assignment" | "routine";
  status?: string;
  courseName?: string;
};

export type EventForm = {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  category: string;
  color: string;
};

export type CalendarResponse = {
  success: boolean;
  events: CalendarEvent[];
};

export type FilterValue = "all" | "study" | "work" | "tasks" | "personal";

export const emptyForm: EventForm = {
  title: "",
  description: "",
  date: "",
  startTime: "",
  endTime: "",
  allDay: true,
  category: "personal",
  color: "violet",
};

export const filterOptions: { label: string; value: FilterValue }[] = [
  { label: "All", value: "all" },
  { label: "Study", value: "study" },
  { label: "Work", value: "work" },
  { label: "Tasks", value: "tasks" },
  { label: "Personal", value: "personal" },
];

export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Event colours the person can choose. `dot` is the Tailwind background class
// used for dots and bars everywhere; `label` is the accessible name.
export const colorChoices = [
  { value: "violet", label: "Violet", dot: "bg-violet-500" },
  { value: "blue", label: "Blue", dot: "bg-blue-500" },
  { value: "green", label: "Green", dot: "bg-emerald-500" },
  { value: "amber", label: "Amber", dot: "bg-amber-500" },
  { value: "red", label: "Red", dot: "bg-rose-500" },
] as const;

export const categoryChoices = [
  { value: "personal", label: "Personal" },
  { value: "meeting", label: "Meeting" },
  { value: "appointment", label: "Appointment" },
  { value: "birthday", label: "Birthday" },
  { value: "other", label: "Other" },
];

// Legend for the month grid: what each dot colour means.
export const legend = [
  { dot: "bg-emerald-500", label: "Study" },
  { dot: "bg-blue-500", label: "Work" },
  { dot: "bg-amber-500", label: "Tasks" },
  { dot: "bg-violet-500", label: "Personal" },
];

// --- dates -----------------------------------------------------------------

export function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// "2026-11-17" as a local noon date (noon avoids daylight-saving edge cases).
export function keyToDate(key: string) {
  return new Date(`${key}T12:00:00`);
}

// First and last day shown in the month grid (whole weeks, Sunday first).
export function getMonthRange(date: Date) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  const end = new Date(last);
  end.setDate(last.getDate() + (6 - last.getDay()));
  return { startDate: dateKey(start), endDate: dateKey(end) };
}

export function getMonthDays(startDate: string, endDate: string) {
  const days: Date[] = [];
  const end = keyToDate(endDate);
  for (
    const current = keyToDate(startDate);
    current <= end;
    current.setDate(current.getDate() + 1)
  ) {
    days.push(new Date(current));
  }
  return days;
}

export function formatLongDate(key: string) {
  return keyToDate(key).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// "Tuesday, 18 Nov" style short line for the agenda heading.
export function formatAgendaDate(key: string) {
  return keyToDate(key).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function formatMonth(date: Date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// --- events ----------------------------------------------------------------

export function getEventFilter(event: CalendarEvent): FilterValue {
  if (event.source === "work") return "work";
  if (event.source === "assignment") return "tasks";
  if (event.source === "routine") return "study";
  return "personal";
}

export function getEventColor(event: CalendarEvent) {
  if (event.source === "work") return "bg-blue-500";
  if (event.source === "assignment") return "bg-amber-500";
  if (event.source === "routine") return "bg-emerald-500";

  switch (event.color || event.category) {
    case "blue":
    case "meeting":
      return "bg-blue-500";
    case "green":
      return "bg-emerald-500";
    case "red":
    case "birthday":
      return "bg-rose-500";
    case "amber":
    case "appointment":
      return "bg-amber-500";
    default:
      return "bg-violet-500";
  }
}

export function getSourceLabel(event: CalendarEvent) {
  if (event.source === "work") return "Work shift";
  if (event.source === "assignment") return "Task";
  if (event.source === "routine") return "Study routine";
  return event.category || "Personal";
}

export function isAllDay(event: CalendarEvent) {
  return Boolean(event.allDay) || (!event.startTime && !event.endTime);
}

export function formatTimeRange(event: CalendarEvent) {
  return isAllDay(event) ? "All day" : `${event.startTime} – ${event.endTime}`;
}

// Where to manage an item that does not belong to the calendar itself.
export function getSourceHref(event: CalendarEvent) {
  if (event.source === "work") return { href: "/work", label: "Open in Work" };
  if (event.source === "assignment")
    return { href: "/tasks", label: "Open in Tasks" };
  if (event.source === "routine")
    return { href: "/study", label: "Open in Study" };
  return null;
}

// All-day first, then by start time.
export function sortByTime(a: CalendarEvent, b: CalendarEvent) {
  return (a.startTime || "").localeCompare(b.startTime || "");
}

// Group events by their day so each grid cell does a lookup, not a filter.
export function groupByDay(events: CalendarEvent[]) {
  const map = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const list = map.get(event.date);
    if (list) list.push(event);
    else map.set(event.date, [event]);
  }
  return map;
}

export function eventKey(event: CalendarEvent, index: number) {
  return `${event.source}-${event.date}-${event.id}-${index}`;
}
