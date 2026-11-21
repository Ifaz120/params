"use client";

import { useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Check, ChevronDown, ChevronLeft, X } from "lucide-react";

import { dayKey, parseDay } from "@/lib/format";
import { addDays, startOfWeek } from "@/lib/period";
import {
  shiftEarnings,
  type PayShiftsResponse,
  type WorkShift,
} from "@/lib/work";
import { useFormatters } from "@/hooks/useFormatters";

import { skipKeyboardFocusOnTouch } from "@/components/ui/dialog-focus";
import { PayShiftsForm, payDescription } from "@/components/work/pay-shifts-dialog";

type OwedSheetProps = {
  open: boolean;
  onClose: () => void;
  // Owed shifts, oldest first.
  shifts: WorkShift[];
  onPaid: (result: PayShiftsResponse["data"]) => void | Promise<void>;
};

// With more owed shifts than this, week groups start folded so the sheet
// shows one line per week.
const FOLD_OVER = 8;
// A week owed this long gets a "Waiting N weeks" note.
const LATE_AFTER_WEEKS = 3;

const toCents = (value: number) => Math.round(value * 100) / 100;

type WeekGroup = {
  start: string;
  label: string;
  range: string;
  waitingWeeks: number;
  shifts: WorkShift[];
  total: number;
};

// "Nov 2 – 8", or "Oct 26 – Nov 1" across months; the year only when it is
// not this year.
function rangeText(start: string, today: string, locale: string) {
  const from = parseDay(start);
  const to = parseDay(addDays(start, 6));
  const thisYear = parseDay(today).getFullYear();
  const withYear = from.getFullYear() !== thisYear || to.getFullYear() !== thisYear;
  const sameMonth = from.getMonth() === to.getMonth();

  const part = (date: Date, month: boolean, year: boolean) =>
    date.toLocaleDateString(locale, {
      day: "numeric",
      ...(month ? { month: "short" } : {}),
      ...(year ? { year: "numeric" } : {}),
    });

  return `${part(from, true, !sameMonth && withYear)} – ${part(to, !sameMonth, withYear)}`;
}

// One group per week (Monday to Sunday, like Balance's week view) that has an
// owed shift, oldest week first: pay usually arrives for the oldest work first.
function groupByWeek(shifts: WorkShift[], today: string, locale: string): WeekGroup[] {
  const thisWeek = startOfWeek(today);
  const groups = new Map<string, WorkShift[]>();

  for (const shift of shifts) {
    const start = startOfWeek(dayKey(shift.date) || today);
    groups.set(start, [...(groups.get(start) ?? []), shift]);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([start, items]) => {
      const waitingWeeks = Math.round(
        (parseDay(thisWeek).getTime() - parseDay(start).getTime()) / (7 * 86_400_000)
      );
      const range = rangeText(start, today, locale);

      return {
        start,
        label: waitingWeeks === 0 ? "This week" : waitingWeeks === 1 ? "Last week" : range,
        range: waitingWeeks === 0 || waitingWeeks === 1 ? range : "",
        waitingWeeks,
        shifts: [...items].sort((a, b) => a.date.localeCompare(b.date)),
        total: toCents(items.reduce((sum, s) => sum + shiftEarnings(s), 0)),
      };
    });
}

// "Owed to you" on Balance: a bottom sheet on phones, a centred window from
// `lg` up. Step 1 picks the shifts a payday covers (grouped by week, folded
// when the list is long); step 2 is the payment day and amounts. With a
// single owed shift it opens straight on step 2.
export default function OwedSheet({ open, onClose, shifts, onPaid }: OwedSheetProps) {
  const [saving, setSaving] = useState(false);

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="sheet-overlay fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />

        <DialogPrimitive.Content
          onOpenAutoFocus={skipKeyboardFocusOnTouch}
          onEscapeKeyDown={(event) => saving && event.preventDefault()}
          onPointerDownOutside={(event) => saving && event.preventDefault()}
          className="sheet-panel fixed inset-x-0 bottom-0 z-50 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl border border-b-0 border-base-300 bg-base-100 text-base-content shadow-2xl outline-none lg:inset-auto lg:left-1/2 lg:top-1/2 lg:max-h-[85dvh] lg:w-[calc(100%-2rem)] lg:max-w-lg lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-3xl lg:border-b"
        >
          <SheetBody
            shifts={shifts}
            saving={saving}
            setSaving={setSaving}
            onClose={onClose}
            onPaid={onPaid}
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

// Mounted only while the sheet is open, so each opening starts fresh.
function SheetBody({
  shifts,
  saving,
  setSaving,
  onClose,
  onPaid,
}: {
  shifts: WorkShift[];
  saving: boolean;
  setSaving: (saving: boolean) => void;
  onClose: () => void;
  onPaid: (result: PayShiftsResponse["data"]) => void | Promise<void>;
}) {
  const { formatMoney, formatWeekdayDate, formatHours, todayKey, locale } = useFormatters();
  const today = todayKey();

  const single = shifts.length === 1;
  const folding = shifts.length > FOLD_OVER;

  const [step, setStep] = useState<"pick" | "pay">(single ? "pay" : "pick");
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [openWeeks, setOpenWeeks] = useState<Set<string>>(() => new Set());

  const groups = useMemo(() => groupByWeek(shifts, today, locale), [shifts, today, locale]);

  const selected = shifts.filter((shift) => picked.has(shift._id));
  const toPay = selected.length > 0 ? selected : shifts;
  const toPayTotal = toCents(toPay.reduce((sum, s) => sum + shiftEarnings(s), 0));

  const toggleShift = (id: string) =>
    setPicked((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleWeek = (group: WeekGroup) =>
    setPicked((previous) => {
      const next = new Set(previous);
      const all = group.shifts.every((s) => next.has(s._id));
      for (const shift of group.shifts) {
        if (all) next.delete(shift._id);
        else next.add(shift._id);
      }
      return next;
    });

  const toggleOpen = (start: string) =>
    setOpenWeeks((previous) => {
      const next = new Set(previous);
      if (next.has(start)) next.delete(start);
      else next.add(start);
      return next;
    });

  const closeButton = (
    <DialogPrimitive.Close
      disabled={saving}
      aria-label="Close"
      className="press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-base-300 text-base-content/70 transition-colors hover:bg-base-200 hover:text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40"
    >
      <X size={18} aria-hidden="true" />
    </DialogPrimitive.Close>
  );

  return (
    <>
      {/* Grab handle: a visual cue that this is a sheet (phones only). */}
      <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-base-300 lg:hidden" />

      <div className="flex shrink-0 items-start gap-3 px-5 pb-4 pt-3 lg:pt-5">
        {step === "pay" && !single && (
          <button
            type="button"
            onClick={() => setStep("pick")}
            disabled={saving}
            aria-label="Back to the list of owed shifts"
            className="press -ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base-content/70 transition-colors hover:bg-base-200 hover:text-base-content disabled:opacity-40"
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <DialogPrimitive.Title className="text-xl font-semibold tracking-tight">
            {step === "pick" ? "Owed to you" : "Mark as paid"}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-0.5 text-sm text-base-content/70">
            {step === "pick"
              ? "Pick the shifts this payday covers."
              : payDescription(toPay.length)}
          </DialogPrimitive.Description>
        </div>

        {closeButton}
      </div>

      {step === "pick" ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-base-300">
            {groups.map((group) => {
              const count = group.shifts.filter((s) => picked.has(s._id)).length;
              const all = count === group.shifts.length;
              const isOpen = !folding || openWeeks.has(group.start);
              const bodyId = `owed-week-${group.start}`;

              const summary =
                count === 0 ? (
                  <>
                    {group.shifts.length} {group.shifts.length === 1 ? "shift" : "shifts"},{" "}
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      {formatMoney(group.total)}
                    </span>
                  </>
                ) : all ? (
                  <>
                    {group.shifts.length === 1 ? "Picked" : `All ${group.shifts.length} picked`},{" "}
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      {formatMoney(group.total)}
                    </span>
                  </>
                ) : (
                  `${count} of ${group.shifts.length} picked`
                );

              const heading = (
                <span className="block min-w-0">
                  <span className="block font-semibold leading-snug">
                    {group.label}
                    {group.range && (
                      <span className="ml-1.5 text-sm font-normal text-base-content/70">
                        {group.range}
                      </span>
                    )}
                  </span>
                  {group.waitingWeeks >= LATE_AFTER_WEEKS && (
                    <span className="my-1 inline-block rounded-full bg-amber-500/10 px-2 py-px text-xs font-semibold text-amber-800 ring-1 ring-amber-500/30 dark:text-amber-300">
                      Waiting {group.waitingWeeks} weeks
                    </span>
                  )}
                  <span className="block text-sm text-base-content/70">{summary}</span>
                </span>
              );

              return (
                <section key={group.start} className="border-b border-base-300 last:border-b-0">
                  <div className="flex items-center gap-3 bg-base-200/60 py-2 pl-4 pr-3">
                    {folding ? (
                      <button
                        type="button"
                        onClick={() => toggleOpen(group.start)}
                        aria-expanded={isOpen}
                        aria-controls={bodyId}
                        className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <ChevronDown
                          size={18}
                          aria-hidden="true"
                          className={`shrink-0 text-base-content/60 transition-transform duration-200 motion-reduce:transition-none ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                        {heading}
                      </button>
                    ) : (
                      <div className="min-w-0 flex-1 py-1">{heading}</div>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleWeek(group)}
                      aria-pressed={all}
                      aria-label={`${all ? "Unpick" : "Pick"} all shifts in ${group.label}${group.range ? ` (${group.range})` : ""}`}
                      className={`press flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors ${
                        all
                          ? "bg-amber-400 text-amber-950"
                          : "border border-base-300 bg-base-100 text-primary hover:bg-base-200"
                      }`}
                    >
                      {all && <Check size={16} aria-hidden="true" />}
                      {all ? "Picked" : "Pick week"}
                    </button>
                  </div>

                  {/* grid-rows 0fr -> 1fr animates the height without measuring it */}
                  <div
                    id={bodyId}
                    className={`grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <ul className="overflow-hidden" inert={!isOpen}>
                      {group.shifts.map((shift) => {
                        const checked = picked.has(shift._id);
                        const inputId = `owed-shift-${shift._id}`;

                        return (
                          <li key={shift._id} className="border-t border-base-300">
                            <label
                              htmlFor={inputId}
                              className={`flex min-h-16 cursor-pointer items-center gap-3 px-4 py-3 transition-colors ${
                                checked ? "bg-amber-500/[0.07]" : "hover:bg-base-200/60"
                              }`}
                            >
                              <input
                                id={inputId}
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleShift(shift._id)}
                                className="checkbox checkbox-warning shrink-0"
                              />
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
                  </div>
                </section>
              );
            })}
          </div>

          <div className="shrink-0 border-t border-base-300 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setStep("pay")}
              className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
            >
              <span className="tabular-nums">
                {selected.length > 0
                  ? `Continue with ${selected.length} (${formatMoney(toPayTotal)})`
                  : `Continue with all ${shifts.length} (${formatMoney(toPayTotal)})`}
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-base-300 px-5 pt-5">
          <PayShiftsForm
            shifts={toPay}
            saving={saving}
            setSaving={setSaving}
            hideHeader
            cancelLabel={single ? "Cancel" : "Back"}
            onCancel={single ? onClose : () => setStep("pick")}
            onPaid={async (result) => {
              onClose();
              await onPaid(result);
            }}
            footerClassName="sticky bottom-0 -mx-5 border-t border-base-300 bg-base-100 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          />
        </div>
      )}
    </>
  );
}
