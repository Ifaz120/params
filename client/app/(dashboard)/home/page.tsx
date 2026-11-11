
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  CalendarDays,
  BookOpen,
  BriefcaseBusiness,
  CheckSquare,
  Clock,
  AlertCircle,
  Plus,
  ArrowRight,
  ListTodo,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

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
  data: Assignment[];
};

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getLocalDate(date: string) {
  return new Date(`${date}T12:00:00`);
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(date: string) {
  return getLocalDate(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getEventStyle(source: CalendarEvent["source"]) {
  switch (source) {
    case "work":
      return {
        color: "bg-blue-400",
        text: "text-blue-400",
        label: "Work",
      };
    case "routine":
      return {
        color: "bg-emerald-400",
        text: "text-emerald-400",
        label: "Study",
      };
    case "assignment":
      return {
        color: "bg-amber-400",
        text: "text-amber-400",
        label: "Task",
      };
    default:
      return {
        color: "bg-violet-400",
        text: "text-violet-400",
        label: "Personal",
      };
  }
}

export default function Home() {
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

  const today = getDateKey(new Date());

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
      setAssignments(results[3].value.data || []);
    } else {
      failures.push("Tasks");
    }

    if (failures.length > 0) {
      setError(`Couldn't load: ${failures.join(", ")}. Try refreshing.`);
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

  const studySessions = events.filter(
    (event) => event.source === "routine"
  ).length;

  const workShifts = events.filter(
    (event) => event.source === "work"
  ).length;

  const pendingAssignments = assignments.filter(
    (assignment) => assignment.status === "pending"
  );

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

  const statCards = [
    {
      title: "Current Balance",
      value: formatCurrency(summary.balance),
      subtitle: "Available balance",
      icon: Wallet,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
      href: "/balance",
    },
    {
      title: "Pending Tasks",
      value: String(pendingAssignments.length),
      subtitle: "Tasks to complete",
      icon: CheckSquare,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
      href: "/tasks",
    },
    {
      title: "Study Sessions",
      value: String(studySessions),
      subtitle: "Scheduled today",
      icon: BookOpen,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      href: "/study",
    },
    {
      title: "Work Shifts",
      value: String(workShifts),
      subtitle: "Scheduled today",
      icon: BriefcaseBusiness,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      href: "/work",
    },
  ];

  return (
    <main className="min-h-screen space-y-7 bg-[#09090f] p-5 text-white sm:p-8">
      {/* Welcome header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-violet-400">
            YOUR PERSONAL SPACE
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {getGreeting()}!
          </h1>

          <p className="mt-2 text-sm text-gray-400 sm:text-base">
            Here's what's happening with your day.
          </p>

          <p className="mt-2 text-xs text-gray-500">
            {new Date().toLocaleDateString("en-BD", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#15151f] px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:border-violet-500/40 hover:text-white disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </section>

      {/* Partial loading error */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          <span>{error}</span>
          <button
            onClick={fetchDashboardData}
            className="underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Quick stats */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <Link
              href={card.href}
              key={card.title}
              className="group rounded-2xl border border-white/10 bg-[#111119] p-5 transition hover:-translate-y-1 hover:border-violet-500/30 hover:bg-[#151520]"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-400">
                  {card.title}
                </p>

                <div className={`rounded-xl p-3 ${card.bg}`}>
                  <Icon size={20} className={card.color} />
                </div>
              </div>

              <div className="mt-5">
                {loading ? (
                  <div className="h-9 w-36 animate-pulse rounded-lg bg-white/10" />
                ) : (
                  <h2 className="text-2xl font-bold tracking-tight">
                    {card.value}
                  </h2>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  {card.subtitle}
                </p>
                <ArrowUpRight
                  size={15}
                  className="text-gray-600 transition group-hover:text-violet-400"
                />
              </div>
            </Link>
          );
        })}
      </section>

      {/* Today's schedule and attention */}
      <section className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        {/* Today's schedule */}
        <div className="rounded-2xl border border-white/10 bg-[#111119]">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
            <div>
              <div className="flex items-center gap-2">
                <CalendarDays size={18} className="text-violet-400" />
                <h2 className="text-lg font-semibold">
                  Today's Schedule
                </h2>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                Your activities for today
              </p>
            </div>

            <Link
              href="/calendar"
              className="flex items-center gap-1 text-sm text-violet-400 transition hover:text-violet-300"
            >
              Calendar
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="p-5 sm:p-6">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-16 animate-pulse rounded-xl bg-white/5"
                  />
                ))}
              </div>
            ) : todayEvents.length === 0 ? (
              <div className="py-10 text-center">
                <CalendarDays
                  size={30}
                  className="mx-auto text-gray-600"
                />
                <p className="mt-3 font-medium text-gray-300">
                  Nothing scheduled today
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Enjoy some free time or plan something new.
                </p>
                <Link
                  href="/calendar"
                  className="mt-4 inline-flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300"
                >
                  Open calendar
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {todayEvents.map((event, index) => {
                  const style = getEventStyle(event.source);

                  return (
                    <div
                      key={`${event.source}-${event.date}-${event.id}-${index}`}
                      className="flex gap-3"
                    >
                      <div className="w-16 shrink-0 pt-1 text-xs text-gray-500">
                        {event.allDay ||
                        (!event.startTime && !event.endTime)
                          ? "All day"
                          : event.startTime}
                      </div>

                      <div
                        className={`w-1 shrink-0 rounded-full ${style.color}`}
                      />

                      <div className="min-w-0 flex-1 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="truncate text-sm font-medium text-gray-200">
                            {event.title}
                          </p>

                          <span
                            className={`text-[11px] font-medium ${style.text}`}
                          >
                            {style.label}
                          </span>
                        </div>

                        {event.description && (
                          <p className="mt-1 line-clamp-1 text-xs text-gray-500">
                            {event.description}
                          </p>
                        )}

                        {event.endTime && event.startTime && (
                          <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                            <Clock size={12} />
                            {event.startTime} – {event.endTime}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Needs attention */}
        <div className="rounded-2xl border border-white/10 bg-[#111119]">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
            <div>
              <div className="flex items-center gap-2">
                <AlertCircle size={18} className="text-amber-400" />
                <h2 className="text-lg font-semibold">
                  Needs Your Attention
                </h2>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                Pending tasks and deadlines
              </p>
            </div>

            <Link
              href="/tasks"
              className="flex items-center gap-1 text-sm text-violet-400 transition hover:text-violet-300"
            >
              All tasks
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="p-5 sm:p-6">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-16 animate-pulse rounded-xl bg-white/5"
                  />
                ))}
              </div>
            ) : attentionAssignments.length === 0 ? (
              <div className="py-10 text-center">
                <CheckSquare
                  size={30}
                  className="mx-auto text-emerald-400"
                />
                <p className="mt-3 font-medium text-gray-300">
                  You're all caught up!
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  No pending tasks need your attention.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {attentionAssignments.map((assignment) => {
                  const overdue =
                    Boolean(assignment.dueDate) &&
                    assignment.dueDate! < today;

                  return (
                    <div
                      key={assignment._id}
                      className="rounded-xl border border-white/5 bg-white/[0.02] p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-200">
                            {assignment.title}
                          </p>

                          <p className="mt-1 text-xs capitalize text-gray-500">
                            {assignment.category || "General"} task
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                            overdue
                              ? "bg-rose-500/10 text-rose-400"
                              : assignment.priority === "high"
                                ? "bg-amber-500/10 text-amber-400"
                                : "bg-white/5 text-gray-400"
                          }`}
                        >
                          {overdue
                            ? "Overdue"
                            : `${assignment.priority || "medium"} priority`}
                        </span>
                      </div>

                      {assignment.dueDate && (
                        <p
                          className={`mt-3 flex items-center gap-1 text-xs ${
                            overdue ? "text-rose-400" : "text-gray-500"
                          }`}
                        >
                          <Clock size={12} />
                          {overdue
                            ? `Was due ${formatDate(assignment.dueDate)}`
                            : `Due ${formatDate(assignment.dueDate)}`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <Link
              href="/tasks"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm text-gray-300 transition hover:border-violet-500/30 hover:text-white"
            >
              <ListTodo size={16} />
              Manage tasks
            </Link>
          </div>
        </div>
      </section>

      {/* Finance overview */}
      <section className="rounded-2xl border border-white/10 bg-[#111119]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2">
              <Wallet size={18} className="text-violet-400" />
              <h2 className="text-lg font-semibold">
                Finance Overview
              </h2>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Your all-time financial summary
            </p>
          </div>

          <Link
            href="/balance"
            className="flex items-center gap-1 text-sm text-violet-400 transition hover:text-violet-300"
          >
            View balance
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/[0.04] p-5">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <TrendingUp size={17} className="text-emerald-400" />
              Total Income
            </div>

            {loading ? (
              <div className="mt-4 h-8 w-36 animate-pulse rounded bg-white/10" />
            ) : (
              <p className="mt-4 text-2xl font-bold text-emerald-400">
                {formatCurrency(summary.income)}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-rose-500/10 bg-rose-500/[0.04] p-5">
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <TrendingDown size={17} className="text-rose-400" />
              Total Expenses
            </div>

            {loading ? (
              <div className="mt-4 h-8 w-36 animate-pulse rounded bg-white/10" />
            ) : (
              <p className="mt-4 text-2xl font-bold text-rose-400">
                {formatCurrency(summary.expense)}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Recent transactions */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111119]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={18} className="text-violet-400" />
              <h2 className="text-lg font-semibold">
                Recent Transactions
              </h2>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              Your latest financial activity
            </p>
          </div>

          <Link
            href="/balance"
            className="flex items-center gap-1 text-sm text-violet-400 transition hover:text-violet-300"
          >
            View all
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="divide-y divide-white/5">
          {loading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-lg bg-white/5"
                />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <div className="mb-4 rounded-2xl bg-violet-500/10 p-4">
                <Wallet size={28} className="text-violet-400" />
              </div>
              <h3 className="font-medium text-gray-200">
                No transactions yet
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Your financial activity will appear here.
              </p>
              <Link
                href="/balance"
                className="mt-4 flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300"
              >
                <Plus size={15} />
                Add transaction
              </Link>
            </div>
          ) : (
            transactions.map((transaction) => {
              const isIncome = transaction.type === "income";

              return (
                <div
                  key={transaction._id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition hover:bg-white/[0.02] sm:px-6"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`rounded-xl p-3 ${
                        isIncome
                          ? "bg-emerald-500/10"
                          : "bg-rose-500/10"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownRight
                          size={20}
                          className="text-emerald-400"
                        />
                      ) : (
                        <ArrowUpRight
                          size={20}
                          className="text-rose-400"
                        />
                      )}
                    </div>

                    <div>
                      <p className="font-medium text-gray-200">
                        {transaction.category}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {transaction.description || transaction.type}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-gray-600">
                        <CalendarDays size={12} />
                        {formatDate(transaction.date)}
                      </p>
                    </div>
                  </div>

                  <p
                    className={`font-semibold ${
                      isIncome ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {isIncome ? "+" : "-"}
                    {formatCurrency(transaction.amount)}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Quick actions */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold">Quick Actions</h2>
          <p className="mt-1 text-sm text-gray-500">
            Get things done without navigating through everything.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Add transaction",
              icon: Wallet,
              href: "/balance",
              color: "text-violet-400",
            },
            {
              title: "Create task",
              icon: CheckSquare,
              href: "/tasks",
              color: "text-amber-400",
            },
            {
              title: "Add work shift",
              icon: BriefcaseBusiness,
              href: "/work",
              color: "text-blue-400",
            },
            {
              title: "Add calendar event",
              icon: CalendarDays,
              href: "/calendar",
              color: "text-emerald-400",
            },
          ].map((action) => {
            const Icon = action.icon;

            return (
              <Link
                href={action.href}
                key={action.title}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#111119] p-4 transition hover:border-violet-500/30 hover:bg-[#151520]"
              >
                <div className="rounded-lg bg-white/5 p-2.5">
                  <Icon size={19} className={action.color} />
                </div>

                <span className="flex-1 text-sm font-medium text-gray-300">
                  {action.title}
                </span>

                <ArrowUpRight
                  size={16}
                  className="text-gray-600"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
