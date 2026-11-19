// Types and helpers shared by the Balance page and its components.

export type TransactionType = "income" | "expense";

export type Transaction = {
  _id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string;
};

export type DayTotals = {
  income: number;
  expense: number;
  count: number;
};

export const incomeText = "text-emerald-600 dark:text-emerald-400";
export const expenseText = "text-rose-600 dark:text-rose-400";

// The server gives money from a completed work shift this category and
// refuses to delete it here (409); the shift owns it. See ADR 0003.
export const SHIFT_EARNINGS_CATEGORY = "Work earnings";

// Sums can pick up floating-point dust (0.1 + 0.2); money has cents.
export const toCents = (value: number) => Math.round(value * 100) / 100;

export function totalsOf(items: Transaction[]): DayTotals {
  let income = 0;
  let expense = 0;

  for (const item of items) {
    if (item.type === "income") income += item.amount;
    else expense += item.amount;
  }

  return { income: toCents(income), expense: toCents(expense), count: items.length };
}
