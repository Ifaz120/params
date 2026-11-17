import { dayKey, formatWeekdayDate } from "@/lib/format";

export type Tab = "overview" | "assignments" | "courses" | "routine";
export type RoutineType = "academic" | "personal";
export type AssignmentPriority = "low" | "medium" | "high";

export type Course = {
  _id: string;
  name: string;
  code?: string;
  credits?: number;
  instructor?: string;
  description?: string;
};

export type RoutineEntry = {
  _id?: string;
  title: string;
  courseId?: Course | string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  notes?: string;
};

export type ScheduleEntry = {
  _id?: string;
  title: string;
  courseId?: Course | string | null;
  startTime: string;
  endTime: string;
  notes?: string;
};

export type Assignment = {
  _id: string;
  title: string;
  description?: string;
  courseId?: Course | string | null;
  dueDate?: string;
  priority: AssignmentPriority;
  status: "pending" | "completed";
};

export type ApiResult<T> = {
  success: boolean;
  message?: string;
} & T;

export type CourseForm = {
  name: string;
  code: string;
  credits: string;
  instructor: string;
  description: string;
};

export type AssignmentForm = {
  title: string;
  description: string;
  courseId: string;
  dueDate: string;
  priority: AssignmentPriority;
};

export type EntryForm = {
  title: string;
  courseId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  notes: string;
};

export const emptyCourse: CourseForm = {
  name: "",
  code: "",
  credits: "",
  instructor: "",
  description: "",
};

export const emptyAssignment: AssignmentForm = {
  title: "",
  description: "",
  courseId: "",
  dueDate: "",
  priority: "medium",
};

export const emptyEntry: EntryForm = {
  title: "",
  courseId: "",
  dayOfWeek: 0,
  startTime: "",
  endTime: "",
  notes: "",
};

export const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

// Selected-state colours for the priority picker (same as Tasks).
export const priorityActive: Record<AssignmentPriority, string> = {
  low: "bg-emerald-500/15 text-emerald-700 shadow-sm dark:text-emerald-300",
  medium: "bg-amber-500/15 text-amber-800 shadow-sm dark:text-amber-300",
  high: "bg-rose-500/15 text-rose-700 shadow-sm dark:text-rose-300",
};

export const priorityDot: Record<AssignmentPriority, string> = {
  low: "bg-emerald-500",
  medium: "bg-amber-500",
  high: "bg-rose-500",
};

export const priorityOptions: { value: AssignmentPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const overdueText = "text-rose-700 dark:text-rose-400";

// 44px icon button used in rows.
export const iconButton =
  "press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base-content/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

// Secondary (outlined) and primary button looks, 44px+ tall.
export const secondaryButton =
  "press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-base-300 bg-base-100 px-4 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50";
export const primaryButton =
  "press inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50";

export const getCourseName = (courseId?: Course | string | null) => {
  if (!courseId) return "";
  return typeof courseId === "string" ? "" : courseId.name;
};

export const getCourseId = (courseId?: Course | string | null) => {
  if (!courseId) return "";
  return typeof courseId === "string" ? courseId : courseId._id;
};

export const isOverdue = (assignment: Assignment) =>
  !!assignment.dueDate &&
  assignment.status === "pending" &&
  assignment.dueDate < todayKey();

export const formatDue = (assignment: Assignment) => {
  const due = assignment.dueDate;
  if (!due) return "No due date";

  const key = dayKey(due);
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrowKey = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

  if (key === todayKey()) return "Due today";
  if (key === tomorrowKey) return "Due tomorrow";

  return `${isOverdue(assignment) ? "Was due" : "Due"} ${formatWeekdayDate(due)}`;
};

const priorityRank: Record<AssignmentPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

// Soonest deadline first; no deadline last; high priority breaks ties.
export const byUrgency = (a: Assignment, b: Assignment) => {
  if (a.dueDate !== b.dueDate) {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }
  return priorityRank[a.priority] - priorityRank[b.priority];
};

export const formatTimeRange = (start?: string, end?: string) => {
  if (!start && !end) return "Anytime";
  return end ? `${start || "…"} – ${end}` : start || "";
};
