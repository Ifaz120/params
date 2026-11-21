"use client";

import { Clock3 } from "lucide-react";

import { owedText, shiftEarnings, type WorkShift } from "@/lib/work";

type OwedCardProps = {
  // Completed shifts whose money has not arrived yet.
  shifts: WorkShift[];
  formatMoney: (amount: number) => string;
  // Opens the "Owed to you" sheet, where shifts are picked and paid.
  onReview: () => void;
};

// The compact "Owed to you" card on Balance: the total and one button. The
// list itself lives in the sheet (owed-sheet.tsx), so the page stays calm
// however many shifts are owed.
export default function OwedCard({ shifts, formatMoney, onReview }: OwedCardProps) {
  const total =
    Math.round(shifts.reduce((sum, shift) => sum + shiftEarnings(shift), 0) * 100) / 100;

  return (
    <section
      aria-labelledby="owed-heading"
      className="rounded-2xl border border-amber-500/30 bg-base-100 p-4"
    >
      <div className="flex items-start gap-3">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/10"
          aria-hidden="true"
        >
          <Clock3 size={20} className={owedText} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 id="owed-heading" className="text-base font-semibold">
              Owed to you
            </h2>
            <p className={`text-lg font-semibold tabular-nums [overflow-wrap:anywhere] ${owedText}`}>
              {formatMoney(total)}
            </p>
          </div>
          <p className="text-sm text-base-content/70">
            {shifts.length} {shifts.length === 1 ? "shift" : "shifts"} from Work, not in your
            balance until paid.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onReview}
        aria-haspopup="dialog"
        className="press mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-amber-500/10 px-4 text-sm font-semibold text-amber-800 ring-1 ring-amber-500/30 transition-colors hover:bg-amber-500/15 dark:text-amber-300"
      >
        Review and mark as paid
      </button>
    </section>
  );
}
