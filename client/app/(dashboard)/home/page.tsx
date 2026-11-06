
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  CalendarDays,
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

export default function Home() {
  const [summary, setSummary] = useState<Summary>({
    income: 0,
    expense: 0,
    balance: 0,
  });

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = useCallback(async () => {
    try {
      setError("");

      const [summaryResponse, transactionResponse] = await Promise.all([
        apiRequest<SummaryResponse>("/transactions/summary"),
        apiRequest<TransactionsResponse>("/transactions"),
      ]);

      setSummary(summaryResponse.data);
      setTransactions(transactionResponse.data.slice(0, 5));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      maximumFractionDigits: 2,
    }).format(amount);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const statCards = [
    {
      title: "Current Balance",
      value: summary.balance,
      icon: Wallet,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
      border: "border-violet-500/20",
    },
    {
      title: "Total Income",
      value: summary.income,
      icon: TrendingUp,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
    },
    {
      title: "Total Expenses",
      value: summary.expense,
      icon: TrendingDown,
      color: "text-rose-400",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
    },
  ];

  return (
    <main className="min-h-screen space-y-8 bg-[#09090f] p-5 text-white sm:p-8">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-violet-400">
            YOUR PERSONAL SPACE
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-gray-400 sm:text-base">
            Here's an overview of your finances and activity.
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

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
          <button
            onClick={fetchDashboardData}
            className="ml-2 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Summary Cards */}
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
                  <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    {formatCurrency(card.value)}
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

      {/* Recent Transactions */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111119]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
          <div>
            <h2 className="text-lg font-semibold">Recent Transactions</h2>
            <p className="mt-1 text-sm text-gray-500">
              Your latest financial activity
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Activity size={16} className="text-violet-400" />
            Latest 5
          </div>
        </div>

        <div className="divide-y divide-white/5">
          {loading ? (
            <div className="p-6 text-sm text-gray-500">
              Loading transactions...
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
            </div>
          ) : (
            transactions.map((transaction) => {
              const isIncome = transaction.type === "income";

              return (
                <div
                  key={transaction._id}
                  className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 transition hover:bg-white/[0.02]"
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
    </main>
  );
}
