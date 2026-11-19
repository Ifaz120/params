"use client";

import { useMemo } from "react";

import { daysIn, leadingBlanks, WEEK_STARTS_ON, type DayRange, type PeriodMode } from "@/lib/period";
import { parseDay } from "@/lib/format";
import type { DayTotals } from "../_lib";

type DayPickerProps = {
  mode: Exclude<PeriodMode, "all">;
  range: DayRange;
  totals: Map<string, DayTotals>;
  selected: string | null;
  todayKey: string;
  locale: string;
  formatMoney: (amount: number) => string;
  // Tapping the selected day again clears it.
  onSelect: (key: string | null) => void;
};

// One small mark per kind of money that moved that day.
function Dots({ totals, light }: { totals?: DayTotals; light: boolean }) {
  return (
    <span className="flex h-1.5 items-center justify-center gap-0.5" aria-hidden="true">
      {totals && totals.expense > 0 && (
        <span className={`size-1.5 rounded-full ${light ? "bg-white" : "bg-rose-500"}`} />
      )}
      {totals && totals.income > 0 && (
        <span className={`size-1.5 rounded-full ${light ? "bg-white/70" : "bg-emerald-500"}`} />
      )}
    </span>
  );
}

// Seven days for a week, a calendar grid for a month. Days with money moving
// get a dot; tap a day to see only that day.
export default function DayPicker({
  mode,
  range,
  totals,
  selected,
  todayKey,
  locale,
  formatMoney,
  onSelect,
}: DayPickerProps) {
  const days = useMemo(() => daysIn(range), [range]);
  const blanks = mode === "month" ? leadingBlanks(range.start) : 0;

  // Weekday names in the saved locale, starting on the week's first day.
  const weekdays = useMemo(() => {
    const monday = new Date(2024, 0, 1 + ((WEEK_STARTS_ON + 6) % 7)); // 1 Jan 2024 is a Monday
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
      return {
        short: date.toLocaleDateString(locale, { weekday: "short" }),
        narrow: date.toLocaleDateString(locale, { weekday: "narrow" }),
      };
    });
  }, [locale]);

  const describe = (key: string) => {
    const dayTotals = totals.get(key);
    const date = parseDay(key).toLocaleDateString(locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

    if (!dayTotals) return `${date}, no transactions`;

    const parts = [`${dayTotals.count} ${dayTotals.count === 1 ? "transaction" : "transactions"}`];
    if (dayTotals.expense > 0) parts.push(`spent ${formatMoney(dayTotals.expense)}`);
    if (dayTotals.income > 0) parts.push(`received ${formatMoney(dayTotals.income)}`);

    return `${date}, ${parts.join(", ")}`;
  };

  return (
    <div role="group" aria-label={mode === "week" ? "Days of the week" : "Days of the month"}>
      {mode === "month" && (
        <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-base-content/70" aria-hidden="true">
          {weekdays.map((weekday, index) => (
            <span key={index}>{weekday.narrow}</span>
          ))}
        </div>
      )}

      <div className={`grid grid-cols-7 ${mode === "week" ? "gap-1" : "gap-y-1"}`}>
        {Array.from({ length: blanks }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden="true" />
        ))}

        {days.map((key, index) => {
          const isSelected = selected === key;
          const isToday = key === todayKey;
          const isFuture = key > todayKey;
          const date = parseDay(key);
          const dayTotals = totals.get(key);

          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              aria-label={describe(key)}
              onClick={() => onSelect(isSelected ? null : key)}
              className={`press mx-auto flex w-full flex-col items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                mode === "week" ? "min-h-[3.75rem] gap-0.5 py-1.5" : "min-h-11 max-w-11 gap-0.5 py-1"
              } ${
                isSelected
                  ? "bg-primary text-primary-content"
                  : isToday
                    ? "bg-primary/10 text-base-content ring-1 ring-primary/40 hover:bg-primary/15"
                    : "text-base-content hover:bg-base-200"
              } ${isFuture && !isSelected ? "opacity-55" : ""}`}
            >
              {mode === "week" && (
                <span
                  className={`text-xs font-medium ${isSelected ? "text-primary-content/85" : "text-base-content/70"}`}
                  aria-hidden="true"
                >
                  {weekdays[index].short}
                </span>
              )}
              <span className="text-[0.9375rem] font-semibold tabular-nums leading-none" aria-hidden="true">
                {date.getDate()}
              </span>
              <Dots totals={dayTotals} light={isSelected} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
