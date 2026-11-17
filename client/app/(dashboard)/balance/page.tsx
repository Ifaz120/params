"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Trash2,
  RefreshCw,
  Receipt,
  Loader2,
} from "lucide-react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { dayKey, formatDayLabel, formatMoney } from "@/lib/format";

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
import ErrorState from "@/components/ui/error-state";
import FormField from "@/components/ui/form-field";
import PageHeader from "@/components/ui/page-header";
import SearchInput from "@/components/ui/search-input";
import SegmentedControl from "@/components/ui/segmented-control";
import SubmitButton from "@/components/ui/submit-button";

type Summary = {
  income: number;
  expense: number;
  balance: number;
};

type TransactionType = "income" | "expense";

type Transaction = {
  _id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string;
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

// The server gives money from a completed work shift this category and
// refuses to delete it here (409); the shift owns it. See ADR 0003.
const SHIFT_EARNINGS_CATEGORY = "Work earnings";

const getToday = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const createInitialForm = (): TransactionForm => ({
  type: "expense",
  amount: "",
  category: "",
  description: "",
  date: getToday(),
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

const inputClasses =
  "w-full min-h-12 rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-base text-base-content outline-none transition placeholder:text-base-content/45 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm";

const incomeText = "text-emerald-600 dark:text-emerald-400";
const expenseText = "text-rose-600 dark:text-rose-400";

export default function BalancePage() {
  const [summary, setSummary] = useState<Summary>({
    income: 0,
    expense: 0,
    balance: 0,
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TransactionForm>(createInitialForm);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null);

  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [categoryError, setCategoryError] = useState("");

  // Fetch summary and transaction history.
  const fetchData = useCallback(async () => {
    try {
      setLoadError("");

      const [summaryResponse, transactionResponse] = await Promise.all([
        apiRequest<SummaryResponse>("/transactions/summary"),
        apiRequest<TransactionsResponse>("/transactions"),
      ]);

      setSummary(summaryResponse.data);
      setTransactions(transactionResponse.data);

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
      ...createInitialForm(),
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
      setForm(createInitialForm());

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

  // Filter transactions.
  const filteredTransactions = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesType = filter === "all" || transaction.type === filter;

      const matchesSearch =
        transaction.category.toLowerCase().includes(searchText) ||
        transaction.description.toLowerCase().includes(searchText);

      return matchesType && matchesSearch;
    });
  }, [transactions, filter, search]);

  // The server sorts newest first; group neighbours that share a day.
  const groups = useMemo(() => {
    const result: { key: string; label: string; items: Transaction[] }[] = [];

    for (const transaction of filteredTransactions) {
      const key = dayKey(transaction.date);
      const last = result[result.length - 1];

      if (last && last.key === key) {
        last.items.push(transaction);
      } else {
        result.push({
          key,
          label: formatDayLabel(transaction.date),
          items: [transaction],
        });
      }
    }

    return result;
  }, [filteredTransactions]);

  const hasFilters = filter !== "all" || search.trim() !== "";

  return (
    <div className="space-y-5 text-base-content lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      {/* Left column on desktop: heading, balance, actions */}
      <div className="space-y-5 lg:sticky lg:top-6">
        <PageHeader
          title="Balance"
          actions={
            <button
              type="button"
              onClick={() => void fetchData()}
              disabled={loading}
              aria-label="Refresh balance"
              className="press flex h-11 w-11 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 transition-colors hover:text-base-content disabled:opacity-50"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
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
          className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
        >
          <p className="text-sm font-medium text-primary-content/80">
            Current balance
          </p>

          {loading ? (
            <div className="mt-2 h-10 w-48 animate-pulse rounded-lg bg-white/20" />
          ) : (
            <p className="mt-1 text-[clamp(1.75rem,8.5vw,2.5rem)] font-bold leading-tight tracking-tight tabular-nums [overflow-wrap:anywhere]">
              {formatMoney(summary.balance)}
            </p>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-primary-content/80">
                <ArrowDownRight size={14} aria-hidden="true" />
                Income
              </dt>
              <dd className="mt-1 text-base font-semibold leading-snug tabular-nums [overflow-wrap:anywhere]">
                {loading ? "…" : formatMoney(summary.income)}
              </dd>
            </div>

            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-primary-content/80">
                <ArrowUpRight size={14} aria-hidden="true" />
                Expenses
              </dt>
              <dd className="mt-1 text-base font-semibold leading-snug tabular-nums [overflow-wrap:anywhere]">
                {loading ? "…" : formatMoney(summary.expense)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3">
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
                  : "Nothing matches"
              }
              description={
                transactions.length === 0
                  ? "Add your first income or expense to start your balance."
                  : "Change the filter or search to see more."
              }
              action={
                hasFilters && transactions.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFilter("all");
                      setSearch("");
                    }}
                    className="press min-h-11 rounded-xl border border-base-300 px-4 text-sm font-medium transition-colors hover:bg-base-200"
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div>
            {groups.map((group) => (
              <div key={group.key || "unknown"}>
                <h3 className="bg-base-200/60 px-4 py-2 text-xs font-semibold text-base-content/60">
                  {group.label}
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
                                ? "Completed work shift"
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

            <FormField label="Amount (BDT)" htmlFor="transaction-amount" required>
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
