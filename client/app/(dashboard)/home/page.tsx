"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  RefreshCw,
  ArrowUpRight,
  ArrowDownLeft,
  CalendarDays,
  BookOpen,
  BriefcaseBusiness,
  CheckSquare,
  ChevronRight,
  Plus,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/app/context/AuthContext";
import { useFormatters } from "@/hooks/useFormatters";
import TourButton from "@/components/tour/TourButton";
import { usePageTour } from "@/hooks/usePageTour";

type Summary = {
  income: number;
  expense: number;
  balance: number;
};

type Transaction = {
  _id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  date: string;
};

type CalendarEvent = {
  id: string;
  _id?: string;
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  source: "calendar" | "work" | "assignment" | "routine";
  status?: string;
  category?: string;
};

type Assignment = {
  _id: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority?: "low" | "medium" | "high";
  status: "pending" | "completed";
  category?: string;
};

type SummaryResponse = {
  success: boolean;
  data: Summary;
};

type TransactionsResponse = {
  success: boolean;
  count: number;
  data: Transaction[];
};

type CalendarResponse = {
  success: boolean;
  count: number;
  events: CalendarEvent[];
};

type AssignmentsResponse = {
  success: boolean;
  count?: number;
  // The server sends the list under "assignments" (not "data"), like the Tasks page reads it.
  assignments: Assignment[];
};

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// "09:30" -> 570 minutes since midnight.
function toMinutes(time?: string) {
  if (!time) return null;
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

// An event with no end time is treated as one hour long.
type EventSpan = { start: number; end: number };

function getEventSpan(event: CalendarEvent): EventSpan | null {
  if (event.allDay) return null;
  const start = toMinutes(event.startTime);
  if (start === null) return null;
  const end = toMinutes(event.endTime) ?? start + 60;
  return { start, end };
}

function formatWait(minutes: number) {
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `in ${hours} h` : `in ${hours} h ${rest} min`;
}

function getEventStyle(source: CalendarEvent["source"]) {
  switch (source) {
    case "work":
      return { bar: "bg-blue-400", text: "text-blue-500", label: "Work" };
    case "routine":
      return { bar: "bg-emerald-400", text: "text-emerald-500", label: "Study" };
    case "assignment":
      return { bar: "bg-amber-400", text: "text-amber-500", label: "Task" };
    default:
      return { bar: "bg-violet-400", text: "text-violet-500", label: "Personal" };
  }
}

// Shared look: one surface, one radius, press feedback for touch.
const surface =
  "rounded-2xl border border-base-300 bg-base-100 dark:bg-base-200";
const press = "press";
const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 focus-visible:ring-offset-base-100";

function SectionHeader({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
      <h2 className="text-base font-semibold">{title}</h2>
      <Link
        href={href}
        className={`-mr-2 flex min-h-11 items-center gap-0.5 rounded-lg px-2 text-sm font-medium text-violet-600 dark:text-violet-400 ${focusRing}`}
      >
        {linkLabel}
        <ChevronRight size={16} aria-hidden />
      </Link>
    </div>
  );
}

function RowSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-base-300/60" />
      ))}
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  // Money, dates and "now" follow the saved currency, country and timezone.
  const fmt = useFormatters();
  const { formatMoney, formatShortDate } = fmt;

  const [summary, setSummary] = useState<Summary>({
    income: 0,
    expense: 0,
    balance: 0,
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // The current time, set after mount (so the server and browser agree) and
  // refreshed every minute so "Next up" stays correct while the page is open.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(fmt.now());
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, [fmt]);

  const today = getDateKey(now ?? fmt.now());

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      apiRequest<SummaryResponse>("/transactions/summary"),
      apiRequest<TransactionsResponse>("/transactions"),
      apiRequest<CalendarResponse>(
        `/calendar?startDate=${today}&endDate=${today}`
      ),
      apiRequest<AssignmentsResponse>("/assignments?status=pending"),
    ]);

    const failures: string[] = [];

    if (results[0].status === "fulfilled") {
      setSummary(results[0].value.data);
    } else {
      failures.push("Finance");
    }

    if (results[1].status === "fulfilled") {
      setTransactions(results[1].value.data.slice(0, 5));
    } else {
      failures.push("Transactions");
    }

    if (results[2].status === "fulfilled") {
      setEvents(results[2].value.events || []);
    } else {
      failures.push("Today's schedule");
    }

    if (results[3].status === "fulfilled") {
      setAssignments(results[3].value.assignments || []);
    } else {
      failures.push("Tasks");
    }

    if (failures.length > 0) {
      setError(`Couldn't load: ${failures.join(", ")}.`);
    }

    setLoading(false);
  }, [today]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const todayEvents = useMemo(() => {
    return [...events].sort((a, b) =>
      (a.startTime || "").localeCompare(b.startTime || "")
    );
  }, [events]);

  const nowMinutes = now ? now.getHours() * 60 + now.getMinutes() : null;

  // The first timed event that has not finished yet.
  let nextUp: { event: CalendarEvent; span: EventSpan } | null = null;
  if (nowMinutes !== null) {
    for (const event of todayEvents) {
      const span = getEventSpan(event);
      if (span && span.end > nowMinutes) {
        nextUp = { event, span };
        break;
      }
    }
  }

  const studySessions = events.filter((e) => e.source === "routine").length;
  const workShifts = events.filter((e) => e.source === "work").length;

  const pendingAssignments = assignments.filter((a) => a.status === "pending");

  const attentionAssignments = [...pendingAssignments]
    .sort((a, b) => {
      const aOverdue = a.dueDate && a.dueDate < today ? 1 : 0;
      const bOverdue = b.dueDate && b.dueDate < today ? 1 : 0;

      if (aOverdue !== bOverdue) return bOverdue - aOverdue;

      const priorityOrder = { high: 0, medium: 1, low: 2 };
      const priorityDifference =
        (priorityOrder[a.priority || "medium"] ?? 1) -
        (priorityOrder[b.priority || "medium"] ?? 1);

      if (priorityDifference !== 0) return priorityDifference;

      return (a.dueDate || "9999-12-31").localeCompare(
        b.dueDate || "9999-12-31"
      );
    })
    .slice(0, 4);

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const stats = [
    {
      label: "Pending tasks",
      value: String(pendingAssignments.length),
      icon: CheckSquare,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      href: "/tasks",
    },
    {
      label: "Study today",
      value: String(studySessions),
      icon: BookOpen,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      href: "/study",
    },
    {
      label: "Shifts today",
      value: String(workShifts),
      icon: BriefcaseBusiness,
      color: "text-blue-500",
      bg: "bg-blue-500/10",
      href: "/work",
    },
  ];

  const quickActions = [
    { title: "Transaction", icon: Wallet, href: "/balance", color: "text-violet-500" },
    { title: "Task", icon: CheckSquare, href: "/tasks?new=1", color: "text-amber-500" },
    { title: "Shift", icon: BriefcaseBusiness, href: "/work?new=1", color: "text-blue-500" },
    { title: "Event", icon: CalendarDays, href: "/calendar?new=1", color: "text-emerald-500" },
  ];

  // Product tour: starts by itself on the first visit, once the page has loaded.
  const { start: startTour } = usePageTour("home", !loading && nowMinutes !== null);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 text-base-content sm:space-y-5">
      {/* Header */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
            {now ? getGreeting(now.getHours()) : "Welcome"}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-base-content/65">
            {now
              ? now.toLocaleDateString(fmt.locale, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })
              : " "}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <TourButton tour="home" onStart={startTour} />

          <button
            onClick={fetchDashboardData}
            disabled={loading}
            aria-label="Refresh"
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 hover:text-violet-500 disabled:opacity-50 dark:bg-base-200 ${press} ${focusRing}`}
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin motion-reduce:animate-none" : ""}
              aria-hidden
            />
          </button>
        </div>
      </header>

      {/* Partial loading error */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-400"
        >
          <span>{error}</span>
          <button
            onClick={fetchDashboardData}
            className={`-mr-2 min-h-11 shrink-0 rounded-lg px-3 font-medium underline ${focusRing}`}
          >
            Try again
          </button>
        </div>
      )}

      {/* Next up: the one bold element on the page */}
      <Link
        href="/calendar"
        data-tour="home-next"
        className={`block rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 p-5 text-white shadow-lg shadow-violet-900/20 ${press} ${focusRing}`}
      >
        {loading || nowMinutes === null ? (
          <div className="space-y-3" aria-hidden>
            <div className="h-4 w-24 animate-pulse rounded bg-white/25" />
            <div className="h-7 w-2/3 animate-pulse rounded bg-white/25" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-white/25" />
          </div>
        ) : nextUp ? (
          <>
            <p className="flex items-center gap-2 text-sm font-medium text-white/80">
              {nextUp.span.start <= nowMinutes && (
                <span className="relative flex size-2" aria-hidden>
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-white/70 motion-reduce:animate-none" />
                  <span className="relative inline-flex size-2 rounded-full bg-white" />
                </span>
              )}
              {nextUp.span.start <= nowMinutes
                ? "Happening now"
                : `Next up, ${formatWait(nextUp.span.start - nowMinutes)}`}
            </p>
            <p className="mt-1 line-clamp-2 text-xl font-semibold leading-snug sm:text-2xl">
              {nextUp.event.title}
            </p>
            <p className="mt-2 text-sm text-white/80">
              {nextUp.event.startTime}
              {nextUp.event.endTime ? ` – ${nextUp.event.endTime}` : ""}
              {" · "}
              {getEventStyle(nextUp.event.source).label}
            </p>

            {nextUp.span.start <= nowMinutes && (
              <div
                role="progressbar"
                aria-label="Progress through this event"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(
                  100,
                  Math.round(
                    ((nowMinutes - nextUp.span.start) /
                      (nextUp.span.end - nextUp.span.start)) *
                      100
                  )
                )}
                className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/20"
              >
                <div
                  className="h-full rounded-full bg-white"
                  style={{
                    width: `${Math.min(
                      100,
                      ((nowMinutes - nextUp.span.start) /
                        (nextUp.span.end - nextUp.span.start)) *
                        100
                    )}%`,
                  }}
                />
              </div>
            )}
          </>
        ) : todayEvents.length > 0 ? (
          <>
            <p className="text-sm font-medium text-white/80">Today</p>
            <p className="mt-1 text-xl font-semibold leading-snug">
              You&apos;re done for the day
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-white/80">Today</p>
            <p className="mt-1 text-xl font-semibold leading-snug">
              Nothing scheduled
            </p>
            <p className="mt-2 text-sm text-white/80">
              Tap to add something to your calendar.
            </p>
          </>
        )}
      </Link>

      {/* Counts */}
      <section
        aria-label="Today at a glance"
        data-tour="home-stats"
        className="grid grid-cols-3 gap-2 sm:gap-3"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Link
              key={stat.label}
              href={stat.href}
              className={`${surface} flex min-h-24 flex-col justify-between p-3 hover:border-violet-500/40 sm:p-4 ${press} ${focusRing}`}
            >
              <div className={`flex size-8 items-center justify-center rounded-lg ${stat.bg}`}>
                <Icon size={17} className={stat.color} aria-hidden />
              </div>

              <div>
                {loading ? (
                  <div className="h-7 w-8 animate-pulse rounded bg-base-300" />
                ) : (
                  <p className="text-2xl font-bold tabular-nums leading-none">
                    {stat.value}
                  </p>
                )}
                <p className="mt-1 text-xs text-base-content/65">
                  {stat.label}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        {/* Today's schedule */}
        <section className={surface} data-tour="home-today">
          <SectionHeader
            title="Today's schedule"
            href="/calendar"
            linkLabel="Calendar"
          />

          <div className="p-4 sm:p-5">
            {loading ? (
              <RowSkeleton />
            ) : todayEvents.length === 0 ? (
              <div className="flex flex-col items-center py-4 text-center">
                <p className="text-sm text-base-content/65">
                  Nothing scheduled today.
                </p>
                <Link
                  href="/calendar?new=1"
                  className={`mt-2 flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-violet-600 dark:text-violet-400 ${focusRing}`}
                >
                  <Plus size={16} aria-hidden />
                  Add an event
                </Link>
              </div>
            ) : (
              <ul className="space-y-2">
                {todayEvents.map((event, index) => {
                  const style = getEventStyle(event.source);
                  const span = getEventSpan(event);
                  const finished =
                    span !== null &&
                    nowMinutes !== null &&
                    span.end <= nowMinutes;
                  const allDay =
                    event.allDay || (!event.startTime && !event.endTime);

                  return (
                    <li
                      key={`${event.source}-${event.date}-${event.id}-${index}`}
                      className={`flex items-stretch gap-3 ${
                        finished ? "opacity-50" : ""
                      }`}
                    >
                      <div className="w-12 shrink-0 pt-3 text-xs tabular-nums text-base-content/65">
                        {allDay ? "All day" : event.startTime}
                      </div>

                      <div className={`w-1 shrink-0 rounded-full ${style.bar}`} />

                      <div className="min-h-14 min-w-0 flex-1 rounded-xl bg-base-200 px-3 py-2.5 dark:bg-base-300/50">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-medium">
                            {event.title}
                          </p>
                          <span
                            className={`shrink-0 text-xs font-medium ${style.text}`}
                          >
                            {style.label}
                          </span>
                        </div>

                        {event.startTime && event.endTime ? (
                          <p className="mt-0.5 text-xs tabular-nums text-base-content/65">
                            {event.startTime} – {event.endTime}
                          </p>
                        ) : event.description ? (
                          <p className="mt-0.5 line-clamp-1 text-xs text-base-content/65">
                            {event.description}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Needs attention */}
        <section className={surface}>
          <SectionHeader
            title="Needs your attention"
            href="/tasks"
            linkLabel="All tasks"
          />

          <div className="p-4 sm:p-5">
            {loading ? (
              <RowSkeleton />
            ) : attentionAssignments.length === 0 ? (
              <p className="py-6 text-center text-sm text-base-content/65">
                You&apos;re all caught up. No pending tasks.
              </p>
            ) : (
              <ul className="space-y-2">
                {attentionAssignments.map((assignment) => {
                  const overdue =
                    Boolean(assignment.dueDate) &&
                    assignment.dueDate! < today;

                  return (
                    <li key={assignment._id}>
                      <Link
                        href="/tasks"
                        className={`flex min-h-14 items-center gap-3 rounded-xl bg-base-200 px-3 py-2.5 dark:bg-base-300/50 ${press} ${focusRing}`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {assignment.title}
                          </p>
                          <p
                            className={`mt-0.5 text-xs ${
                              overdue
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-base-content/65"
                            }`}
                          >
                            {assignment.dueDate
                              ? `${overdue ? "Was due" : "Due"} ${formatShortDate(
                                  assignment.dueDate
                                )}`
                              : "No due date"}
                          </p>
                        </div>

                        {(overdue || assignment.priority === "high") && (
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                              overdue
                                ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {overdue ? "Overdue" : "High"}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Money: balance, totals and latest activity in one place */}
      <section className={`${surface} overflow-hidden`} data-tour="home-balance">
        <SectionHeader title="Balance" href="/balance" linkLabel="Details" />

        <div className="px-4 pb-4 pt-2 sm:px-5">
          {loading ? (
            <div className="h-9 w-44 animate-pulse rounded bg-base-300" />
          ) : (
            <p className="break-words text-3xl font-bold tabular-nums tracking-tight">
              {formatMoney(summary.balance)}
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-emerald-500/10 px-3 py-2.5">
              <p className="text-xs text-base-content/65">Income</p>
              <p className="mt-0.5 break-words text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {loading ? " " : formatMoney(summary.income)}
              </p>
            </div>
            <div className="rounded-xl bg-rose-500/10 px-3 py-2.5">
              <p className="text-xs text-base-content/65">Expenses</p>
              <p className="mt-0.5 break-words text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                {loading ? " " : formatMoney(summary.expense)}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-base-300">
          {loading ? (
            <div className="p-4 sm:p-5">
              <RowSkeleton />
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-8 text-center">
              <p className="text-sm text-base-content/65">
                No transactions yet.
              </p>
              <Link
                href="/balance"
                className={`mt-2 flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-violet-600 dark:text-violet-400 ${focusRing}`}
              >
                <Plus size={16} aria-hidden />
                Add transaction
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-base-300">
              {transactions.map((transaction) => {
                const isIncome = transaction.type === "income";

                return (
                  <li
                    key={transaction._id}
                    className="flex min-h-16 items-center gap-3 px-4 py-3 sm:px-5"
                  >
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                        isIncome ? "bg-emerald-500/10" : "bg-rose-500/10"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft
                          size={18}
                          className="text-emerald-500"
                          aria-label="Income"
                        />
                      ) : (
                        <ArrowUpRight
                          size={18}
                          className="text-rose-500"
                          aria-label="Expense"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {transaction.category}
                      </p>
                      <p className="truncate text-xs text-base-content/65">
                        {formatShortDate(transaction.date)}
                        {transaction.description
                          ? ` · ${transaction.description}`
                          : ""}
                      </p>
                    </div>

                    <p
                      className={`shrink-0 text-sm font-semibold tabular-nums ${
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {isIncome ? "+" : "−"}
                      {formatMoney(transaction.amount)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Quick actions */}
      <section aria-label="Add something" data-tour="home-add">
        <h2 className="mb-2 text-base font-semibold">Add</h2>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                href={action.href}
                key={action.title}
                className={`${surface} flex min-h-20 flex-col items-center justify-center gap-1.5 px-1 py-3 hover:border-violet-500/40 ${press} ${focusRing}`}
              >
                <Icon size={22} className={action.color} aria-hidden />
                <span className="text-xs font-medium">{action.title}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
