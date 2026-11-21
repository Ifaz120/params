"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Trash2,
  RefreshCw,
  Receipt,
  Loader2,
  X,
} from "lucide-react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { dayKey, parseDay } from "@/lib/format";
import {
  getRange,
  isInRange,
  shiftAnchor,
  startOfWeek,
  type DayRange,
  type PeriodMode,
} from "@/lib/period";
import { useFormatters } from "@/hooks/useFormatters";
import {
  isOwed,
  shiftEarnings,
  type PayShiftsResponse,
  type WorkShift,
  type WorkShiftsResponse,
} from "@/lib/work";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import ConfirmDialog from "@/components/ui/confirm-dialog";
import EmptyState from "@/components/ui/empty-state";
import { inputClasses } from "@/components/ui/field-styles";
import ErrorState from "@/components/ui/error-state";
import FormField from "@/components/ui/form-field";
import PageHeader from "@/components/ui/page-header";
import TourButton from "@/components/tour/TourButton";
import { usePageTour } from "@/hooks/usePageTour";
import SearchInput from "@/components/ui/search-input";
import SegmentedControl from "@/components/ui/segmented-control";
import SubmitButton from "@/components/ui/submit-button";

import CategoryBreakdown from "./_components/category-breakdown";
import DayPicker from "./_components/day-picker";
import OwedCard from "./_components/owed-card";
import OwedSheet from "./_components/owed-sheet";
import PeriodBar from "./_components/period-bar";
import {
  expenseText,
  incomeText,
  SHIFT_EARNINGS_CATEGORY,
  totalsOf,
  type DayTotals,
  type Transaction,
  type TransactionType,
} from "./_lib";

type Summary = {
  income: number;
  expense: number;
  balance: number;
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

type TransactionForm = {
  type: TransactionType;
  amount: string;
  category: string;
  description: string;
  date: string;
};

type Filter = "all" | TransactionType;

const createInitialForm = (today: string): TransactionForm => ({
  type: "expense",
  amount: "",
  category: "",
  description: "",
  date: today,
});

const categories: Record<TransactionType, string[]> = {
  income: ["Salary", "Freelancing", "Business", "Investment", "Gift", "Other"],
  expense: [
    "Food",
    "Transport",
    "Education",
    "Shopping",
    "Bills",
    "Entertainment",
    "Health",
    "Other",
  ],
};

const filterOptions: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
];

// useSearchParams needs a Suspense boundary, so the page is wrapped below.
function BalanceContent() {
  // Money and dates follow the saved currency, country and timezone.
  const {
    formatMoney,
    formatWeekdayDate,
    formatMonth,
    todayKey,
    yesterdayKey,
    locale,
    currency,
  } = useFormatters();

  const [summary, setSummary] = useState<Summary>({
    income: 0,
    expense: 0,
    balance: 0,
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  // Completed shifts whose pay has not arrived ("Owed to you").
  const [owedShifts, setOwedShifts] = useState<WorkShift[]>([]);

  // The "Owed to you" sheet is open while the address has ?owed=1. Opening
  // adds a history entry, so the phone's Back button closes the sheet instead
  // of leaving Balance, and /balance?owed=1 can be linked to directly.
  const sheetRequested = useSearchParams().get("owed") === "1";
  const pushedSheetEntry = useRef(false);

  useEffect(() => {
    // Back (or forward) moved off our entry: it is no longer ours to pop.
    const onPopState = () => {
      pushedSheetEntry.current = false;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const openOwedSheet = () => {
    window.history.pushState(null, "", "?owed=1");
    pushedSheetEntry.current = true;
  };

  const closeOwedSheet = () => {
    if (pushedSheetEntry.current) {
      pushedSheetEntry.current = false;
      window.history.back();
    } else {
      // Opened from a link: drop the parameter without adding history.
      window.history.replaceState(null, "", window.location.pathname);
    }
  };

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TransactionForm>(() =>
    createInitialForm(todayKey())
  );

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null);

  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [categoryError, setCategoryError] = useState("");

  // Which part of the history is on screen: a week, a month or everything.
  const [mode, setMode] = useState<PeriodMode>("week");
  const [anchor, setAnchor] = useState(() => todayKey());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const today = todayKey();
  const range: DayRange | null = useMemo(() => getRange(mode, anchor), [mode, anchor]);

  // Fetch summary and transaction history.
  const fetchData = useCallback(async () => {
    try {
      setLoadError("");

      const [summaryResponse, transactionResponse, shiftResponse] = await Promise.all([
        apiRequest<SummaryResponse>("/transactions/summary"),
        apiRequest<TransactionsResponse>("/transactions"),
        // Owed shifts are extra: if they fail to load, Balance still works.
        apiRequest<WorkShiftsResponse>("/work-shifts").catch(() => null),
      ]);

      setSummary(summaryResponse.data);
      setTransactions(transactionResponse.data);
      if (shiftResponse) {
        setOwedShifts(
          shiftResponse.data
            .filter(isOwed)
            .sort((a, b) => a.date.localeCompare(b.date)) // oldest first
        );
      }

      return true;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load transaction data.";

      setLoadError(message);

      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  // Open transaction modal.
  const openModal = (type: TransactionType) => {
    setForm({
      ...createInitialForm(todayKey()),
      type,
    });

    setCategoryError("");
    setModalOpen(true);
  };

  // Create transaction.
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify.error("Enter an amount greater than 0.");
      return;
    }

    if (!form.category.trim()) {
      setCategoryError("Choose a category.");
      return;
    }

    try {
      setSubmitting(true);

      await apiRequest("/transactions", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          amount,
        }),
      });

      setModalOpen(false);
      setForm(createInitialForm(todayKey()));

      // Show the week or month the new transaction landed in.
      if (range && !isInRange(form.date, range)) {
        setAnchor(form.date);
        setSelectedDay(null);
      }

      notify.success("Transaction added.");

      await fetchData();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't add the transaction."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const owedTotal = useMemo(
    () => Math.round(owedShifts.reduce((sum, s) => sum + shiftEarnings(s), 0) * 100) / 100,
    [owedShifts]
  );

  // After a payday: show the period the new income landed in, then reload.
  const handlePaid = async (result: PayShiftsResponse["data"]) => {
    const paidDay = result.shifts[0]?.paidAt ? dayKey(result.shifts[0].paidAt) : "";

    if (paidDay && range && !isInRange(paidDay, range)) {
      setAnchor(paidDay);
      setSelectedDay(null);
    }

    await fetchData();
  };

  // Open delete confirmation.
  const openDeleteConfirmation = (transaction: Transaction) => {
    setTransactionToDelete(transaction);
    setConfirmOpen(true);
  };

  // Delete transaction after confirmation.
  const handleDelete = async () => {
    if (!transactionToDelete) return;

    const id = transactionToDelete._id;

    try {
      setDeletingId(id);

      await apiRequest(`/transactions/${id}`, {
        method: "DELETE",
      });

      setConfirmOpen(false);
      setTransactionToDelete(null);

      notify.success("Transaction deleted.");

      await fetchData();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't delete the transaction."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Earliest and latest days with a transaction, so the arrows never lead to
  // a long run of empty weeks. The current period is always reachable.
  const bounds = useMemo(() => {
    let min = today;
    let max = today;

    for (const transaction of transactions) {
      const key = dayKey(transaction.date);
      if (!key) continue;
      if (key < min) min = key;
      if (key > max) max = key;
    }

    return { min, max };
  }, [transactions, today]);

  // Everything inside the chosen week or month, before type, search or day.
  const periodTransactions = useMemo(
    () => transactions.filter((transaction) => isInRange(dayKey(transaction.date), range)),
    [transactions, range]
  );

  const dayTotals = useMemo(() => {
    const byDay = new Map<string, Transaction[]>();

    for (const transaction of periodTransactions) {
      const key = dayKey(transaction.date);
      byDay.set(key, [...(byDay.get(key) ?? []), transaction]);
    }

    const totals = new Map<string, DayTotals>();
    byDay.forEach((items, key) => totals.set(key, totalsOf(items)));
    return totals;
  }, [periodTransactions]);

  const periodTotals: DayTotals = useMemo(
    () =>
      mode === "all"
        ? { income: summary.income, expense: summary.expense, count: transactions.length }
        : totalsOf(periodTransactions),
    [mode, summary, transactions.length, periodTransactions]
  );

  // Filter the period's transactions by day, type and search.
  const filteredTransactions = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return periodTransactions.filter((transaction) => {
      const matchesDay = !selectedDay || dayKey(transaction.date) === selectedDay;
      const matchesType = filter === "all" || transaction.type === filter;

      const matchesSearch =
        transaction.category.toLowerCase().includes(searchText) ||
        transaction.description.toLowerCase().includes(searchText);

      return matchesDay && matchesType && matchesSearch;
    });
  }, [periodTransactions, selectedDay, filter, search]);

  const dayLabel = useCallback(
    (key: string) =>
      key === today
        ? "Today"
        : key === yesterdayKey()
          ? "Yesterday"
          : formatWeekdayDate(key),
    [today, yesterdayKey, formatWeekdayDate]
  );

  // The server sorts newest first; group neighbours that share a day.
  const groups = useMemo(() => {
    const result: {
      key: string;
      label: string;
      items: Transaction[];
      net: number;
    }[] = [];

    for (const transaction of filteredTransactions) {
      const key = dayKey(transaction.date);
      const last = result[result.length - 1];

      if (last && last.key === key) {
        last.items.push(transaction);
      } else {
        result.push({
          key,
          label: key ? dayLabel(key) : "Invalid date",
          items: [transaction],
          net: 0,
        });
      }
    }

    for (const group of result) {
      const totals = totalsOf(group.items);
      group.net = Math.round((totals.income - totals.expense) * 100) / 100;
    }

    return result;
  }, [filteredTransactions, dayLabel]);

  // ---- Period wording ----
  const rangeText = useMemo(() => {
    if (!range) return "";

    const start = parseDay(range.start);
    const end = parseDay(range.end);
    const thisYear = parseDay(today).getFullYear();
    const withYear = start.getFullYear() !== thisYear || end.getFullYear() !== thisYear;

    const part = (date: Date, month: boolean, year: boolean) =>
      date.toLocaleDateString(locale, {
        day: "numeric",
        ...(month ? { month: "short" } : {}),
        ...(year ? { year: "numeric" } : {}),
      });

    const sameMonth =
      start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();

    return `${part(start, !sameMonth, !sameMonth && withYear)} – ${part(end, true, withYear)}`;
  }, [range, today, locale]);

  const isCurrentPeriod = !range || isInRange(today, range);

  const period = useMemo(() => {
    if (mode === "month" && range) {
      const monthName = formatMonth(parseDay(range.start));
      const thisMonthStart = getRange("month", today)!.start;
      const lastMonthStart = getRange("month", shiftAnchor("month", today, -1))!.start;

      if (range.start === thisMonthStart) {
        return { title: "This month", subtitle: monthName, phrase: "this month" };
      }
      if (range.start === lastMonthStart) {
        return { title: "Last month", subtitle: monthName, phrase: "last month" };
      }
      return { title: monthName, subtitle: "", phrase: `in ${monthName}` };
    }

    if (mode === "week" && range) {
      const weeksAgo = Math.round(
        (parseDay(startOfWeek(today)).getTime() - parseDay(range.start).getTime()) /
          (7 * 86_400_000)
      );

      const title =
        weeksAgo === 0
          ? "This week"
          : weeksAgo === 1
            ? "Last week"
            : weeksAgo === -1
              ? "Next week"
              : weeksAgo > 1
                ? `${weeksAgo} weeks ago`
                : `In ${-weeksAgo} weeks`;

      return { title, subtitle: rangeText, phrase: title.toLowerCase() };
    }

    return { title: "All time", subtitle: "", phrase: "of all time" };
  }, [mode, range, today, rangeText, formatMonth]);

  const changeMode = (next: PeriodMode) => {
    setMode(next);
    setAnchor(today);
    setSelectedDay(null);
  };

  const move = (direction: -1 | 1) => {
    setAnchor(shiftAnchor(mode, anchor, direction));
    setSelectedDay(null);
  };

  const canGoBack = !!range && range.start > bounds.min;
  const canGoForward = !!range && range.end < bounds.max;

  const hasFilters = filter !== "all" || search.trim() !== "" || selectedDay !== null;

  // Product tour: starts by itself on the first visit, once the data is in.
  const { start: startTour } = usePageTour("balance", !loading && !loadError);

  const net = Math.round((periodTotals.income - periodTotals.expense) * 100) / 100;

  return (
    <div className="space-y-5 text-base-content lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      {/* Left column on desktop: heading, balance, actions */}
      <div className="space-y-5 lg:sticky lg:top-6">
        <PageHeader
          title="Balance"
          actions={
            <>
              <TourButton tour="balance" onStart={startTour} />
              <button
                type="button"
                onClick={() => void fetchData()}
                disabled={loading}
                aria-label="Refresh balance"
                className="press flex h-11 w-11 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 transition-colors hover:text-base-content disabled:opacity-50"
              >
                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              </button>
            </>
          }
        />

        {loadError && !loading && (
          <ErrorState
            title="Couldn't load your transactions"
            description={loadError}
            onRetry={() => void fetchData()}
          />
        )}

        {/* The one bold element: current balance with income and expenses inside it */}
        <section
          aria-label="Balance summary"
          data-tour="balance-summary"
          className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
        >
          <p className="text-sm font-medium text-primary-content/80">
            {mode === "all" ? "Current balance" : `Net ${period.phrase}`}
          </p>

          {loading ? (
            <div className="mt-2 h-10 w-48 animate-pulse rounded-lg bg-white/20" />
          ) : (
            <p className="mt-1 text-[clamp(1.75rem,8.5vw,2.5rem)] font-bold leading-tight tracking-tight tabular-nums [overflow-wrap:anywhere]">
              {formatMoney(mode === "all" ? summary.balance : net)}
            </p>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-primary-content/80">
                <ArrowDownRight size={14} aria-hidden="true" />
                Income
              </dt>
              <dd className="mt-1 text-base font-semibold leading-snug tabular-nums [overflow-wrap:anywhere]">
                {loading ? "…" : formatMoney(periodTotals.income)}
              </dd>
            </div>

            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-primary-content/80">
                <ArrowUpRight size={14} aria-hidden="true" />
                Expenses
              </dt>
              <dd className="mt-1 text-base font-semibold leading-snug tabular-nums [overflow-wrap:anywhere]">
                {loading ? "…" : formatMoney(periodTotals.expense)}
              </dd>
            </div>
          </dl>

          {!loading && (mode !== "all" || owedTotal > 0) && (
            <div className="mt-4 space-y-1.5 border-t border-white/20 pt-3 text-sm text-primary-content/85">
              {mode !== "all" && (
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>Balance overall</span>
                  <span className="font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {formatMoney(summary.balance)}
                  </span>
                </p>
              )}
              {owedTotal > 0 && (
                <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>Owed to you, not yet in balance</span>
                  <span className="font-semibold tabular-nums [overflow-wrap:anywhere]">
                    {formatMoney(owedTotal)}
                  </span>
                </p>
              )}
            </div>
          )}
        </section>

        {/* Actions */}
        <div data-tour="balance-add" className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => openModal("income")}
            className="press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            <Plus size={18} aria-hidden="true" />
            Add income
          </button>

          <button
            type="button"
            onClick={() => openModal("expense")}
            className={`press flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-rose-500/10 px-4 text-sm font-semibold ring-1 ring-rose-500/25 transition-colors hover:bg-rose-500/20 ${expenseText}`}
          >
            <Plus size={18} aria-hidden="true" />
            Add expense
          </button>
        </div>

        {!loading && !loadError && owedShifts.length > 0 && (
          <div data-tour="balance-owed">
            <OwedCard
              shifts={owedShifts}
              formatMoney={formatMoney}
              onReview={openOwedSheet}
            />
          </div>
        )}

        {!loading && !loadError && (
          <div data-tour="balance-categories">
            <CategoryBreakdown
              transactions={periodTransactions}
              periodLabel={period.phrase}
              formatMoney={formatMoney}
            />
          </div>
        )}
      </div>

      {/* Transaction history */}
      <section
        aria-label="Transactions"
        className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
      >
        <div className="space-y-3 border-b border-base-300 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Transactions</h2>

            {!loading && !loadError && (
              <p className="text-sm text-base-content/60" aria-live="polite">
                {filteredTransactions.length}{" "}
                {filteredTransactions.length === 1 ? "entry" : "entries"}
              </p>
            )}
          </div>

          <div data-tour="balance-period">
            <PeriodBar
              mode={mode}
              onModeChange={changeMode}
              title={period.title}
              subtitle={period.subtitle}
              isCurrent={isCurrentPeriod}
              currentName={mode === "month" ? "month" : "week"}
              canGoBack={canGoBack}
              canGoForward={canGoForward}
              onBack={() => move(-1)}
              onForward={() => move(1)}
              onJumpToCurrent={() => {
                setAnchor(today);
                setSelectedDay(null);
              }}
            />
          </div>

          {range && mode !== "all" && !loading && !loadError && (
            <div data-tour="balance-days">
              <DayPicker
                mode={mode}
                range={range}
                totals={dayTotals}
                selected={selectedDay}
                todayKey={today}
                locale={locale}
                formatMoney={formatMoney}
                onSelect={setSelectedDay}
              />
            </div>
          )}

          {selectedDay && (
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              aria-label={`Showing ${dayLabel(selectedDay)} only. Show the whole ${mode} again`}
              className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-primary/10 pl-4 pr-3 text-sm font-medium text-primary transition-colors hover:bg-primary/15"
            >
              {dayLabel(selectedDay)}
              <X size={16} aria-hidden="true" />
            </button>
          )}

          <div data-tour="balance-filter" className="space-y-3">
            <SegmentedControl
              label="Filter by type"
              options={filterOptions}
              value={filter}
              onChange={setFilter}
            />

            <SearchInput
              label="Search transactions"
              placeholder="Search category or note"
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>

        {loading ? (
          <ul aria-hidden="true" className="divide-y divide-base-300">
            {[0, 1, 2, 3].map((item) => (
              <li key={item} className="flex items-center gap-3 px-4 py-4">
                <div className="h-11 w-11 animate-pulse rounded-full bg-base-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/3 animate-pulse rounded bg-base-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-base-200" />
                </div>
                <div className="h-4 w-20 animate-pulse rounded bg-base-200" />
              </li>
            ))}
          </ul>
        ) : loadError ? (
          <p className="p-6 text-center text-sm text-base-content/60">
            Your transactions will show here once they load.
          </p>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<Receipt size={24} />}
              title={
                transactions.length === 0
                  ? "No transactions yet"
                  : hasFilters
                    ? "Nothing matches"
                    : mode === "all"
                      ? "No transactions yet"
                      : `Nothing ${period.phrase}`
              }
              description={
                transactions.length === 0
                  ? "Add your first income or expense to start your balance."
                  : hasFilters
                    ? "Change the filter, search or day to see more."
                    : "No money moved in this period. Try another one, or add a transaction."
              }
              action={
                transactions.length > 0 ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilter("all");
                          setSearch("");
                          setSelectedDay(null);
                        }}
                        className="press min-h-11 rounded-xl border border-base-300 px-4 text-sm font-medium transition-colors hover:bg-base-200"
                      >
                        Clear filters
                      </button>
                    )}
                    {mode !== "all" && (
                      <button
                        type="button"
                        onClick={() => changeMode("all")}
                        className="press min-h-11 rounded-xl border border-base-300 px-4 text-sm font-medium transition-colors hover:bg-base-200"
                      >
                        Show all time
                      </button>
                    )}
                  </div>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div>
            {groups.map((group) => (
              <div key={group.key || "unknown"}>
                <h3 className="flex items-baseline justify-between gap-3 bg-base-200/60 px-4 py-2 text-xs font-semibold text-base-content/70">
                  <span>{group.label}</span>
                  <span className="font-medium tabular-nums">
                    <span className="sr-only">Day total </span>
                    {group.net > 0 ? "+" : group.net < 0 ? "−" : ""}
                    {formatMoney(Math.abs(group.net))}
                  </span>
                </h3>

                <ul className="divide-y divide-base-300">
                  {group.items.map((transaction) => {
                    const isIncome = transaction.type === "income";
                    const isShiftEarning =
                      transaction.category === SHIFT_EARNINGS_CATEGORY;
                    const isDeleting = deletingId === transaction._id;

                    return (
                      <li
                        key={transaction._id}
                        className="flex min-h-[4.5rem] items-center gap-3 px-4 py-3"
                      >
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                            isIncome ? "bg-emerald-500/10" : "bg-rose-500/10"
                          }`}
                          aria-hidden="true"
                        >
                          {isIncome ? (
                            <ArrowDownRight size={20} className={incomeText} />
                          ) : (
                            <ArrowUpRight size={20} className={expenseText} />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">
                            {transaction.category}
                          </p>
                          <p className="truncate text-sm text-base-content/60">
                            {transaction.description ||
                              (isShiftEarning
                                ? "Paid work shift"
                                : isIncome
                                  ? "Income"
                                  : "Expense")}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <p
                            className={`text-sm font-semibold tabular-nums ${
                              isIncome ? incomeText : expenseText
                            }`}
                          >
                            <span className="sr-only">
                              {isIncome ? "Income" : "Expense"}{" "}
                            </span>
                            {isIncome ? "+" : "−"}
                            {formatMoney(transaction.amount)}
                          </p>

                          {isShiftEarning ? (
                            // Earnings from a completed shift are removed from Work, not here.
                            <span
                              className="w-12 text-center text-xs leading-tight text-base-content/60"
                            >
                              From Work
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openDeleteConfirmation(transaction)}
                              disabled={isDeleting}
                              aria-label={`Delete ${transaction.category} transaction`}
                              className="press flex h-11 w-11 items-center justify-center rounded-xl text-base-content/50 transition-colors hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-40"
                            >
                              {isDeleting ? (
                                <Loader2 size={17} className="animate-spin" />
                              ) : (
                                <Trash2 size={17} />
                              )}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add transaction modal */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          if (submitting) return;
          setModalOpen(open);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl">Add transaction</DialogTitle>

            <DialogDescription>
              Record money you received or spent.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            <SegmentedControl
              label="Transaction type"
              options={[
                { value: "expense", label: "Expense" },
                { value: "income", label: "Income" },
              ]}
              value={form.type}
              onChange={(type) => {
                setForm({ ...form, type, category: "" });
                setCategoryError("");
              }}
              activeClassName={{
                income: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                expense: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
              }}
            />

            <FormField label={`Amount (${currency})`} htmlFor="transaction-amount" required>
              <input
                id="transaction-amount"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                className={`${inputClasses} text-lg font-semibold tabular-nums`}
              />
            </FormField>

            <FormField
              label="Category"
              htmlFor="transaction-category"
              required
              error={categoryError}
            >
              <div
                id="transaction-category"
                role="radiogroup"
                aria-label="Category"
                className="flex flex-wrap gap-2"
              >
                {categories[form.type].map((category) => {
                  const selected = form.category === category;

                  return (
                    <button
                      key={category}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setForm({ ...form, category });
                        setCategoryError("");
                      }}
                      className={`press min-h-10 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        selected
                          ? "border-primary bg-primary text-primary-content"
                          : "border-base-300 bg-base-100 text-base-content/75 hover:bg-base-200"
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </FormField>

            <FormField label="Note" htmlFor="transaction-description" hint="Optional">
              <input
                id="transaction-description"
                type="text"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="What was it for?"
                className={inputClasses}
              />
            </FormField>

            <FormField label="Date" htmlFor="transaction-date" required>
              <input
                id="transaction-date"
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={inputClasses}
              />
            </FormField>

            <DialogFooter className="mt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
                className="press min-h-12 rounded-xl border border-base-300 px-5 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <SubmitButton
                isLoading={submitting}
                loadingText="Saving…"
                className="min-h-12 flex-1"
              >
                Save transaction
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* "Owed to you": pick the shifts a payday covers, then pay them */}
      <OwedSheet
        open={sheetRequested && !loading && owedShifts.length > 0}
        onClose={closeOwedSheet}
        shifts={owedShifts}
        onPaid={handlePaid}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (deletingId) return;

          setConfirmOpen(open);

          if (!open) {
            setTransactionToDelete(null);
          }
        }}
        title="Delete transaction?"
        description={
          transactionToDelete
            ? `This removes the ${transactionToDelete.type} "${transactionToDelete.category}" of ${formatMoney(transactionToDelete.amount)}. You can't undo this.`
            : "This removes the transaction. You can't undo this."
        }
        confirmText="Delete transaction"
        cancelText="Keep it"
        onConfirm={handleDelete}
        isLoading={deletingId !== null}
        variant="danger"
      />
    </div>
  );
}

export default function BalancePage() {
  return (
    <Suspense fallback={null}>
      <BalanceContent />
    </Suspense>
  );
}
