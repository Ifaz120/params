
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
  X,
  CalendarDays,
  Search,
  Receipt,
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

const initialForm: TransactionForm = {
  type: "expense",
  amount: "",
  category: "",
  description: "",
  date: new Date().toISOString().split("T")[0],
};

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

export default function BalancePage() {
  const [summary, setSummary] = useState<Summary>({
    income: 0,
    expense: 0,
    balance: 0,
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TransactionForm>(initialForm);

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Fetch summary and transaction history
  const fetchData = useCallback(async () => {
    try {
      setError("");

      const [summaryResponse, transactionResponse] = await Promise.all([
        apiRequest<SummaryResponse>("/transactions/summary"),
        apiRequest<TransactionsResponse>("/transactions"),
      ]);

      setSummary(summaryResponse.data);
      setTransactions(transactionResponse.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load transaction data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Currency formatter
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      maximumFractionDigits: 2,
    }).format(amount);

  // Date formatter
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  // Open transaction modal
  const openModal = (type: "income" | "expense") => {
    setForm({
      ...initialForm,
      type,
      date: new Date().toISOString().split("T")[0],
    });
    setError("");
    setSuccessMessage("");
    setModalOpen(true);
  };

  // Create transaction
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (!form.category.trim()) {
      setError("Please select a category.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await apiRequest("/transactions", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          amount,
        }),
      });

      setModalOpen(false);
      setForm(initialForm);
      setSuccessMessage("Transaction added successfully.");

      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to add transaction."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete transaction
  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await apiRequest(`/transactions/${id}`, {
        method: "DELETE",
      });

      setSuccessMessage("Transaction deleted successfully.");
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete transaction."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Filter transactions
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
      color: "text-violet-400",
      bg: "bg-violet-500/10",
      border: "border-violet-500/20",
    },
    {
      title: "Total Income",
      amount: summary.income,
      icon: TrendingUp,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
    },
    {
      title: "Total Expenses",
      amount: summary.expense,
      icon: TrendingDown,
      color: "text-rose-400",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
    },
  ];

  return (
    <main className="space-y-8 text-white">

      {/* Page heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-violet-400">
            FINANCIAL OVERVIEW
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Balance
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Keep track of your income, expenses and financial activity.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#15151f] px-4 py-3 text-sm text-gray-300 transition hover:border-violet-500/40 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </section>

      {/* Notifications */}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss error">
            <X size={17} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {successMessage}
          <button
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className={`rounded-2xl border ${card.border} bg-[#111119] p-6 transition hover:-translate-y-1 hover:bg-[#151520]`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-400">
                  {card.title}
                </p>

                <div className={`rounded-xl p-3 ${card.bg}`}>
                  <Icon size={21} className={card.color} />
                </div>
              </div>

              <div className="mt-6">
                {loading ? (
                  <div className="h-9 w-40 animate-pulse rounded-lg bg-white/10" />
                ) : (
                  <h2 className="text-2xl font-bold sm:text-3xl">
                    {formatCurrency(card.amount)}
                  </h2>
                )}
              </div>

              <p className="mt-3 text-xs text-gray-500">
                All-time transaction summary
              </p>
            </div>
          );
        })}
      </section>

      {/* Quick actions */}
      <section className="rounded-2xl border border-violet-500/15 bg-gradient-to-r from-[#1b1035] to-[#11111c] p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-violet-300">
              QUICK ACTIONS
            </p>

            <h2 className="mt-2 text-xl font-semibold">
              Manage your money
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Record your financial activity whenever you need.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => openModal("income")}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400"
            >
              <Plus size={17} />
              Add Income
            </button>

            <button
              onClick={() => openModal("expense")}
              className="flex items-center gap-2 rounded-xl bg-rose-500/15 px-5 py-3 text-sm font-semibold text-rose-300 ring-1 ring-rose-500/20 transition hover:bg-rose-500/25"
            >
              <Plus size={17} />
              Add Expense
            </button>
          </div>
        </div>
      </section>

      {/* Transaction history */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111119]">

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 p-6">
          <div>
            <h2 className="text-lg font-semibold">Transaction History</h2>
            <p className="mt-1 text-sm text-gray-500">
              All your recorded income and expenses.
            </p>
          </div>

          <span className="rounded-lg bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-300">
            {filteredTransactions.length} transactions
          </span>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {["all", "income", "expense"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-4 py-2 text-xs font-medium capitalize transition ${
                  filter === item
                    ? "bg-violet-600 text-white"
                    : "bg-white/[0.04] text-gray-400 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                {item === "all" ? "All Transactions" : item}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#09090f] px-3 py-2.5 sm:w-64">
            <Search size={16} className="text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transactions..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-gray-600"
            />
          </div>
        </div>

        {/* Transaction list */}
        <div className="divide-y divide-white/[0.05]">
          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading transactions...
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <div className="mb-4 rounded-2xl bg-violet-500/10 p-4">
                <Receipt size={28} className="text-violet-400" />
              </div>

              <h3 className="font-medium text-gray-200">
                No transactions found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Try another filter or add a new transaction.
              </p>
            </div>
          ) : (
            filteredTransactions.map((transaction) => {
              const isIncome = transaction.type === "income";

              return (
                <div
                  key={transaction._id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition hover:bg-white/[0.02]"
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
                          className="text-emerald-400"
                        />
                      ) : (
                        <ArrowUpRight
                          size={20}
                          className="text-rose-400"
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-200">
                        {transaction.category}
                      </p>

                      <p className="mt-1 truncate text-xs text-gray-500">
                        {transaction.description || transaction.type}
                      </p>

                      <p className="mt-1 flex items-center gap-1 text-xs text-gray-600">
                        <CalendarDays size={12} />
                        {formatDate(transaction.date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <p
                      className={`whitespace-nowrap text-sm font-semibold ${
                        isIncome ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(transaction.amount)}
                    </p>

                    <button
                      onClick={() => handleDelete(transaction._id)}
                      disabled={deletingId === transaction._id}
                      aria-label="Delete transaction"
                      title="Delete transaction"
                      className="rounded-lg p-2 text-gray-600 transition hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-40"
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
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-violet-500/20 bg-[#11111c] shadow-2xl shadow-black/50">

            <div className="flex items-center justify-between border-b border-white/10 p-6">
              <div>
                <h2 className="text-xl font-semibold">
                  Add Transaction
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Record a new financial activity.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={submitting}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">

              {/* Transaction type */}
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-400">
                  Transaction Type
                </label>

                <div className="grid grid-cols-2 gap-3">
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
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                            : "border-rose-500/40 bg-rose-500/10 text-rose-400"
                          : "border-white/10 bg-white/[0.03] text-gray-400"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-400">
                  Amount (BDT)
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.amount}
                  onChange={(e) =>
                    setForm({ ...form, amount: e.target.value })
                  }
                  placeholder="Enter amount"
                  className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                />
              </div>

              {/* Category */}
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-400">
                  Category
                </label>

                <select
                  required
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                >
                  <option value="">Select category</option>

                  {categories[form.type].map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-400">
                  Description (optional)
                </label>

                <input
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="What was this transaction for?"
                  className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500"
                />
              </div>

              {/* Date */}
              <div>
                <label className="mb-2 block text-xs font-medium text-gray-400">
                  Transaction Date
                </label>

                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:from-violet-500 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    Save Transaction
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
