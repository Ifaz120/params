
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  Trash2,
  RefreshCw,
  CalendarDays,
  Search,
  Receipt,
} from "lucide-react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import ConfirmDialog from "@/components/ui/confirm-dialog";
import LoadingState from "@/components/ui/loading-state";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import FormField from "@/components/ui/form-field";
import SubmitButton from "@/components/ui/submit-button";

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
  type: "income" | "expense";
  amount: string;
  category: string;
  description: string;
  date: string;
};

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

const categories = {
  income: [
    "Salary",
    "Freelancing",
    "Business",
    "Investment",
    "Gift",
    "Other",
  ],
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

const formatTransactionDate = (date: string) => {
  const dateOnly = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  const parsedDate = dateOnly
    ? new Date(
        Number(dateOnly[1]),
        Number(dateOnly[2]) - 1,
        Number(dateOnly[3])
      )
    : new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Invalid date";

  return parsedDate.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const inputClasses =
  "w-full rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content outline-none transition placeholder:text-base-content/40 focus:border-primary focus:ring-2 focus:ring-primary/15";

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

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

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

  // Currency formatter.
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      maximumFractionDigits: 2,
    }).format(amount);

  // Open transaction modal.
  const openModal = (type: "income" | "expense") => {
    setForm({
      ...createInitialForm(),
      type,
    });

    setModalOpen(true);
  };

  // Create transaction.
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify.error("Please enter a valid amount.");
      return;
    }

    if (!form.category.trim()) {
      notify.error("Please select a category.");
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

      notify.success("Transaction added successfully.");

      await fetchData();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Failed to add transaction."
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

      notify.success("Transaction deleted successfully.");

      await fetchData();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Failed to delete transaction."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Filter transactions.
  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const matchesType =
        filter === "all" || transaction.type === filter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        transaction.category.toLowerCase().includes(searchText) ||
        transaction.description.toLowerCase().includes(searchText);

      return matchesType && matchesSearch;
    });
  }, [transactions, filter, search]);

  const statCards = [
    {
      title: "Current Balance",
      amount: summary.balance,
      icon: Wallet,
      color: "text-violet-500",
      bg: "bg-violet-500/10",
      border: "border-violet-500/20",
    },
    {
      title: "Total Income",
      amount: summary.income,
      icon: TrendingUp,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
    },
    {
      title: "Total Expenses",
      amount: summary.expense,
      icon: TrendingDown,
      color: "text-rose-500",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
    },
  ];

  return (
    <main className="space-y-8 text-base-content">
      {/* Page heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-primary">
            FINANCIAL OVERVIEW
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Balance
          </h1>

          <p className="mt-2 text-sm text-base-content/60">
            Keep track of your income, expenses and financial activity.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-sm font-medium text-base-content transition hover:border-primary/40 hover:bg-base-200 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      {/* Loading error */}
      {loadError && !loading && (
        <ErrorState
          title="Couldn't load transactions"
          description={loadError}
          onRetry={fetchData}
        />
      )}

      {/* Summary cards */}
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className={`rounded-2xl border ${card.border} bg-base-100 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-base-content/65">
                  {card.title}
                </p>

                <div className={`rounded-xl p-3 ${card.bg}`}>
                  <Icon size={21} className={card.color} />
                </div>
              </div>

              <div className="mt-6">
                {loading ? (
                  <div className="h-9 w-40 animate-pulse rounded-lg bg-base-300" />
                ) : (
                  <h2 className="text-2xl font-bold sm:text-3xl">
                    {formatCurrency(card.amount)}
                  </h2>
                )}
              </div>

              <p className="mt-3 text-xs text-base-content/50">
                All-time transaction summary
              </p>
            </div>
          );
        })}
      </section>

      {/* Quick actions */}
      <section className="rounded-2xl border border-primary/20 bg-gradient-to-r from-violet-500/10 to-primary/5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-primary">
              QUICK ACTIONS
            </p>

            <h2 className="mt-2 text-xl font-semibold">
              Manage your money
            </h2>

            <p className="mt-1 text-sm text-base-content/60">
              Record your financial activity whenever you need.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => openModal("income")}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <Plus size={17} />
              Add Income
            </button>

            <button
              type="button"
              onClick={() => openModal("expense")}
              className="flex items-center gap-2 rounded-xl bg-rose-500/10 px-5 py-3 text-sm font-semibold text-rose-600 ring-1 ring-rose-500/20 transition hover:bg-rose-500/20 dark:text-rose-400"
            >
              <Plus size={17} />
              Add Expense
            </button>
          </div>
        </div>
      </section>

      {/* Transaction history */}
      <section className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-base-300 p-6">
          <div>
            <h2 className="text-lg font-semibold">Transaction History</h2>
            <p className="mt-1 text-sm text-base-content/55">
              All your recorded income and expenses.
            </p>
          </div>

          <span className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
            {filteredTransactions.length} transactions
          </span>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-base-300 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {["all", "income", "expense"].map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-4 py-2 text-xs font-medium capitalize transition ${
                  filter === item
                    ? "bg-primary text-primary-content"
                    : "bg-base-200 text-base-content/65 hover:bg-base-300 hover:text-base-content"
                }`}
              >
                {item === "all" ? "All Transactions" : item}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200 px-3 py-2.5 transition focus-within:border-primary sm:w-64">
            <Search size={16} className="shrink-0 text-base-content/45" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-full bg-transparent text-xs text-base-content outline-none placeholder:text-base-content/40"
            />
          </div>
        </div>

        {/* Transaction list */}
        <div className="divide-y divide-base-300">
          {loading ? (
            <LoadingState message="Loading transactions..." />
          ) : loadError ? (
            <div className="p-6 text-center text-sm text-base-content/55">
              Transaction history is unavailable.
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Receipt size={24} />}
                title={
                  transactions.length === 0
                    ? "No transactions yet"
                    : "No transactions found"
                }
                description={
                  transactions.length === 0
                    ? "Your recorded income and expenses will appear here."
                    : "Try another filter or search term."
                }
              />
            </div>
          ) : (
            filteredTransactions.map((transaction) => {
              const isIncome = transaction.type === "income";

              return (
                <div
                  key={transaction._id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition hover:bg-base-200/70"
                >
                  <div className="flex min-w-0 items-center gap-4">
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
                          className="text-emerald-500"
                        />
                      ) : (
                        <ArrowUpRight
                          size={20}
                          className="text-rose-500"
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium text-base-content">
                        {transaction.category}
                      </p>

                      <p className="mt-1 truncate text-xs text-base-content/60">
                        {transaction.description || transaction.type}
                      </p>

                      <p className="mt-1 flex items-center gap-1 text-xs text-base-content/45">
                        <CalendarDays size={12} />
                        {formatTransactionDate(transaction.date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <p
                      className={`whitespace-nowrap text-sm font-semibold ${
                        isIncome ? "text-emerald-500" : "text-rose-500"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(transaction.amount)}
                    </p>

                    <button
                      type="button"
                      onClick={() => openDeleteConfirmation(transaction)}
                      disabled={deletingId === transaction._id}
                      aria-label={`Delete ${transaction.category} transaction`}
                      title="Delete transaction"
                      className="rounded-lg p-2 text-base-content/40 transition hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-40"
                    >
                      {deletingId === transaction._id ? (
                        <RefreshCw size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Add transaction modal */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          if (submitting) return;
          setModalOpen(open);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto border border-base-300 bg-base-100 p-0 text-base-content">
          <DialogHeader className="border-b border-base-300 p-6">
            <DialogTitle className="text-xl">
              Add Transaction
            </DialogTitle>

            <DialogDescription className="text-xs text-base-content/55">
              Record a new financial activity.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            {/* Transaction type */}
            <FormField label="Transaction Type" htmlFor="transaction-type">
              <div
                id="transaction-type"
                className="grid grid-cols-2 gap-3"
              >
                {(["income", "expense"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() =>
                      setForm({ ...form, type, category: "" })
                    }
                    className={`rounded-xl border py-3 text-sm font-medium capitalize transition ${
                      form.type === type
                        ? type === "income"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : "border-base-300 bg-base-200 text-base-content/65 hover:bg-base-300"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </FormField>

            {/* Amount */}
            <FormField
              label="Amount (BDT)"
              htmlFor="transaction-amount"
              required
            >
              <input
                id="transaction-amount"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) =>
                  setForm({ ...form, amount: e.target.value })
                }
                placeholder="Enter amount"
                className={inputClasses}
              />
            </FormField>

            {/* Category */}
            <FormField
              label="Category"
              htmlFor="transaction-category"
              required
            >
              <select
                id="transaction-category"
                required
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
                className={inputClasses}
              >
                <option value="">Select category</option>

                {categories[form.type].map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </FormField>

            {/* Description */}
            <FormField
              label="Description (optional)"
              htmlFor="transaction-description"
            >
              <input
                id="transaction-description"
                type="text"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="What was this transaction for?"
                className={inputClasses}
              />
            </FormField>

            {/* Date */}
            <FormField
              label="Transaction Date"
              htmlFor="transaction-date"
              required
            >
              <input
                id="transaction-date"
                type="date"
                required
                value={form.date}
                onChange={(e) =>
                  setForm({ ...form, date: e.target.value })
                }
                className={inputClasses}
              />
            </FormField>

            <DialogFooter className="border-t border-base-300 pt-5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={submitting}
                className="rounded-xl border border-base-300 px-4 py-2.5 text-sm font-medium text-base-content/75 transition hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <SubmitButton
                isLoading={submitting}
                loadingText="Saving..."
                className="flex-1 bg-gradient-to-r from-violet-600 to-purple-600 py-3.5 text-white shadow-lg shadow-violet-900/20 hover:from-violet-500 hover:to-purple-500"
              >
                <Plus size={17} />
                Save Transaction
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
            ? `Are you sure you want to delete this ${transactionToDelete.type} transaction (${transactionToDelete.category}, ${formatCurrency(transactionToDelete.amount)})? This action cannot be undone.`
            : "Are you sure you want to delete this transaction?"
        }
        confirmText="Delete Transaction"
        cancelText="Keep Transaction"
        onConfirm={handleDelete}
        isLoading={deletingId !== null}
        variant="danger"
      />
    </main>
  );
}
