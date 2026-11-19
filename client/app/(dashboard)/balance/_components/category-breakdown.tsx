"use client";

import { useMemo } from "react";

import type { Transaction } from "../_lib";
import { toCents } from "../_lib";

type CategoryBreakdownProps = {
  // Already limited to the period (and day) being shown. Only expenses count.
  transactions: Transaction[];
  periodLabel: string;
  formatMoney: (amount: number) => string;
};

const MAX_ROWS = 5;

// Where the money went: expenses by category for the period, biggest first.
// The bars are one colour at falling strength, so the card stays quiet.
export default function CategoryBreakdown({
  transactions,
  periodLabel,
  formatMoney,
}: CategoryBreakdownProps) {
  const { rows, total } = useMemo(() => {
    const byCategory = new Map<string, number>();

    for (const transaction of transactions) {
      if (transaction.type !== "expense") continue;
      byCategory.set(
        transaction.category,
        (byCategory.get(transaction.category) ?? 0) + transaction.amount
      );
    }

    const sorted = [...byCategory.entries()]
      .map(([category, amount]) => ({ category, amount: toCents(amount) }))
      .sort((a, b) => b.amount - a.amount);

    const shown = sorted.slice(0, MAX_ROWS);
    const rest = sorted.slice(MAX_ROWS);

    if (rest.length > 0) {
      shown.push({
        category: `${rest.length} more`,
        amount: toCents(rest.reduce((sum, item) => sum + item.amount, 0)),
      });
    }

    return { rows: shown, total: toCents(sorted.reduce((sum, item) => sum + item.amount, 0)) };
  }, [transactions]);

  return (
    <section
      aria-label="Spending by category"
      className="rounded-2xl border border-base-300 bg-base-100 p-4"
    >
      <h2 className="text-base font-semibold">Where it went</h2>
      <p className="text-sm text-base-content/70">Expenses {periodLabel}</p>

      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-base-content/70">
          No expenses {periodLabel}. Spending shows up here by category.
        </p>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {rows.map((row, index) => {
            const share = total > 0 ? (row.amount / total) * 100 : 0;

            return (
              <li key={row.category}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium">{row.category}</span>
                  <span className="shrink-0 tabular-nums">
                    {formatMoney(row.amount)}
                    <span className="ml-1.5 text-xs text-base-content/70">
                      {Math.round(share)}%
                    </span>
                  </span>
                </div>

                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-base-200"
                  role="presentation"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${Math.max(share, 2)}%`,
                      opacity: Math.max(1 - index * 0.14, 0.4),
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
