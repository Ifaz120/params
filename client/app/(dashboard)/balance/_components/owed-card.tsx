"use client";

import { useMemo, useState } from "react";
import { BadgeCheck, ChevronDown, Clock3 } from "lucide-react";

import { owedText, shiftEarnings, type WorkShift } from "@/lib/work";

type OwedCardProps = {
  // Completed shifts whose money has not arrived yet, oldest first.
  shifts: WorkShift[];
  formatMoney: (amount: number) => string;
  formatWeekdayDate: (date: string) => string;
  formatHours: (hours: number) => string;
  // Opens the "Mark as paid" dialog for these shifts.
  onPay: (shifts: WorkShift[]) => void;
};

// Rows shown before "Show N more", so a long list does not push the rest of
// the page far down on a phone.
const COLLAPSED_ROWS = 4;

// "Owed to you": shifts completed as "Not yet". The money is not in the
// balance until it is marked as paid. One payday usually covers several
// shifts, so rows can be ticked and paid together; with nothing ticked the
// button pays all of them.
export default function OwedCard({
  shifts,
  formatMoney,
  formatWeekdayDate,
  formatHours,
  onPay,
}: OwedCardProps) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [expanded, setExpanded] = useState(false);

  // Ticks for shifts that have since been paid or reopened simply drop out.
  const selected = useMemo(
    () => shifts.filter((shift) => picked.has(shift._id)),
    [shifts, picked]
  );

  const total = useMemo(
    () => Math.round(shifts.reduce((sum, s) => sum + shiftEarnings(s), 0) * 100) / 100,
    [shifts]
  );
  const selectedTotal =
    Math.round(selected.reduce((sum, s) => sum + shiftEarnings(s), 0) * 100) / 100;

  const allPicked = selected.length === shifts.length;
  // With one shift there is nothing to choose between.
  const pickable = shifts.length > 1;
  const hidden = shifts.length - COLLAPSED_ROWS;
  const visible = expanded || hidden <= 0 ? shifts : shifts.slice(0, COLLAPSED_ROWS);

  const toggle = (id: string) =>
    setPicked((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const payLabel =
    selected.length > 0
      ? selected.length === 1
        ? "Mark 1 as paid"
        : `Mark ${selected.length} as paid`
      : shifts.length === 1
        ? "Mark as paid"
        : "Mark all as paid";

  return (
    <section
      aria-labelledby="owed-heading"
      className="overflow-hidden rounded-2xl border border-amber-500/30 bg-base-100"
    >
      <div className="flex items-start gap-3 p-4">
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
            {shifts.length} {shifts.length === 1 ? "shift" : "shifts"} from Work,
            not in your balance until paid.
          </p>
        </div>
      </div>

      {pickable && (
        <div className="flex items-center justify-between gap-3 border-t border-base-300 px-4 py-1">
          <p className="text-sm text-base-content/70" aria-live="polite">
            {selected.length > 0
              ? `${selected.length} picked, ${formatMoney(selectedTotal)}`
              : "Tick the shifts this payday covers"}
          </p>
          <button
            type="button"
            onClick={() =>
              setPicked(allPicked ? new Set() : new Set(shifts.map((s) => s._id)))
            }
            className="press min-h-11 shrink-0 rounded-lg px-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
          >
            {allPicked ? "Clear" : "Pick all"}
          </button>
        </div>
      )}

      <ul className="divide-y divide-base-300 border-t border-base-300">
        {visible.map((shift) => {
          const checked = picked.has(shift._id);
          const inputId = `owed-${shift._id}`;

          return (
            <li key={shift._id}>
              <label
                htmlFor={pickable ? inputId : undefined}
                className={`flex min-h-16 items-center gap-3 px-4 py-3 transition-colors ${
                  checked
                    ? "cursor-pointer bg-amber-500/[0.07]"
                    : pickable
                      ? "cursor-pointer hover:bg-base-200/60"
                      : ""
                }`}
              >
                {pickable && (
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(shift._id)}
                    className="checkbox checkbox-warning shrink-0"
                  />
                )}

                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-snug [overflow-wrap:anywhere]">
                    {shift.title}
                  </span>
                  <span className="block text-sm text-base-content/70">
                    {formatWeekdayDate(shift.date)}, {formatHours(shift.durationHours)}
                  </span>
                </span>

                <span className="shrink-0 text-right text-sm font-semibold tabular-nums">
                  {formatMoney(shiftEarnings(shift))}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="press flex min-h-11 w-full items-center justify-center gap-1.5 border-t border-base-300 text-sm font-medium text-base-content/70 transition-colors hover:bg-base-200/60"
        >
          {expanded ? "Show fewer" : `Show ${hidden} more`}
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={`transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      )}

      <div className="border-t border-base-300 p-4">
        <button
          type="button"
          onClick={() => onPay(selected.length > 0 ? selected : shifts)}
          className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
        >
          <BadgeCheck size={18} aria-hidden="true" />
          {payLabel}
        </button>
      </div>
    </section>
  );
}
