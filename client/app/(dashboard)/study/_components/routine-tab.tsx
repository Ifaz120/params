"use client";

import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";

import { useFormatters } from "@/hooks/useFormatters";
import EmptyState from "@/components/ui/empty-state";
import { inputClasses } from "@/components/ui/field-styles";
import SegmentedControl from "@/components/ui/segmented-control";

import {
  DAYS,
  SHORT_DAYS,
  formatTimeRange,
  iconButton,
  primaryButton,
  secondaryButton,
  type RoutineEntry,
  type RoutineType,
  type ScheduleEntry,
} from "../_lib";

const routineOptions: { value: RoutineType; label: string }[] = [
  { value: "academic", label: "Academic" },
  { value: "personal", label: "Personal" },
];

type RoutineTabProps = {
  loading: boolean;
  routineType: RoutineType;
  onRoutineTypeChange: (type: RoutineType) => void;
  entries: RoutineEntry[];
  onAddEntry: (day: number) => void;
  onEditEntry: (entry: RoutineEntry) => void;
  onDeleteEntry: (entry: RoutineEntry) => void;

  selectedDate: string;
  onSelectedDateChange: (date: string) => void;
  onShiftDate: (amount: number) => void;
  scheduleSource: "weekly" | "override";
  effectiveEntries: ScheduleEntry[];
  onChangeEffective: (index: number, field: keyof ScheduleEntry, value: string) => void;
  onAddEffective: () => void;
  onRemoveEffective: (index: number) => void;
  onSaveOverride: () => void;
  onRestoreWeekly: () => void;
};

export default function RoutineTab({
  loading,
  routineType,
  onRoutineTypeChange,
  entries,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  selectedDate,
  onSelectedDateChange,
  onShiftDate,
  scheduleSource,
  effectiveEntries,
  onChangeEffective,
  onAddEffective,
  onRemoveEffective,
  onSaveOverride,
  onRestoreWeekly,
}: RoutineTabProps) {
  const { formatWeekdayDate, now } = useFormatters();
  const today = now().getDay();
  const [day, setDay] = useState(today);

  const dayEntries = entries
    .filter((entry) => entry.dayOfWeek === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-5">
        <SegmentedControl
          label="Routine type"
          options={routineOptions}
          value={routineType}
          onChange={onRoutineTypeChange}
        />

        <section
          aria-label="Weekly routine"
          className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
        >
          <div className="space-y-3 border-b border-base-300 p-4">
            <div>
              <h2 className="text-lg font-semibold">
                {routineType === "academic" ? "Academic" : "Personal"} routine
              </h2>
              <p className="mt-0.5 text-sm text-base-content/60">
                What repeats every week.
              </p>
            </div>

            {/* Day strip */}
            <div
              role="radiogroup"
              aria-label="Day of the week"
              className="-mx-2 grid grid-cols-7 rounded-xl bg-base-200 p-0.5"
            >
              {SHORT_DAYS.map((label, index) => {
                const selected = index === day;
                const hasEntries = entries.some((e) => e.dayOfWeek === index);

                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${DAYS[index]}${index === today ? " (today)" : ""}${hasEntries ? ", has entries" : ""}`}
                    onClick={() => setDay(index)}
                    className={`press flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[0.8125rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selected
                        ? "bg-base-100 text-base-content shadow-sm"
                        : "text-base-content/60 hover:text-base-content"
                    }`}
                  >
                    {label}
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        hasEntries
                          ? selected
                            ? "bg-primary"
                            : "bg-base-content/40"
                          : "bg-transparent"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold">
                {DAYS[day]}
                {day === today && (
                  <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    Today
                  </span>
                )}
              </h3>

              <button type="button" onClick={() => onAddEntry(day)} className={secondaryButton}>
                <Plus size={16} aria-hidden="true" />
                Add entry
              </button>
            </div>
          </div>

          {loading ? (
            <ul aria-hidden="true" className="divide-y divide-base-300">
              {[0, 1].map((item) => (
                <li key={item} className="space-y-2 px-4 py-4">
                  <div className="h-4 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
                  <div className="h-3 w-1/3 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
                </li>
              ))}
            </ul>
          ) : dayEntries.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<CalendarDays size={24} />}
                title={`Nothing on ${DAYS[day]}`}
                description="Add an entry and it will repeat every week."
              />
            </div>
          ) : (
            <ul className="divide-y divide-base-300">
              {dayEntries.map((entry, index) => (
                <li key={entry._id || index} className="flex items-start gap-1 px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => onEditEntry(entry)}
                    aria-label={`Edit entry: ${entry.title}`}
                    className="flex min-w-0 flex-1 gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-base-200/60 active:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span className="w-24 shrink-0 text-sm font-medium tabular-nums text-primary">
                      {formatTimeRange(entry.startTime, entry.endTime)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-medium [overflow-wrap:anywhere]">
                        {entry.title}
                      </span>
                      {entry.notes && (
                        <span className="mt-0.5 block text-sm text-base-content/70 [overflow-wrap:anywhere]">
                          {entry.notes}
                        </span>
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry)}
                    aria-label={`Delete entry: ${entry.title}`}
                    className={`${iconButton} hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400`}
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* One-day override */}
      <section
        aria-label="Change a single date"
        className="space-y-4 rounded-2xl border border-base-300 bg-base-100 p-4"
      >
        <div>
          <h2 className="text-lg font-semibold">Change one date</h2>
          <p className="mt-0.5 text-sm text-base-content/60">
            Replaces your {routineType} routine for that day only.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onShiftDate(-1)}
            aria-label="Previous day"
            className={`${secondaryButton} w-11 px-0`}
          >
            <ChevronLeft size={18} />
          </button>
          <input
            type="date"
            aria-label="Date to change"
            value={selectedDate}
            onChange={(event) => onSelectedDateChange(event.target.value)}
            className={`${inputClasses} min-w-0 flex-1`}
          />
          <button
            type="button"
            onClick={() => onShiftDate(1)}
            aria-label="Next day"
            className={`${secondaryButton} w-11 px-0`}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              scheduleSource === "override"
                ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
            }`}
          >
            {scheduleSource === "override" ? "Changed for this date" : "Weekly routine"}
          </span>
          <span className="text-base-content/70">
            {selectedDate ? formatWeekdayDate(selectedDate) : ""}
          </span>
        </div>

        <div className="space-y-3">
          {effectiveEntries.length === 0 && (
            <p className="rounded-xl bg-base-200/60 px-4 py-5 text-center text-sm text-base-content/70">
              No entries on this date.
            </p>
          )}

          {effectiveEntries.map((entry, index) => (
            <div
              key={index}
              className="space-y-3 rounded-xl border border-base-300 bg-base-200/40 p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  value={entry.title}
                  onChange={(event) => onChangeEffective(index, "title", event.target.value)}
                  placeholder="Entry title"
                  aria-label={`Entry ${index + 1} title`}
                  className={`${inputClasses} min-w-0 flex-1`}
                />
                <button
                  type="button"
                  onClick={() => onRemoveEffective(index)}
                  aria-label={`Remove entry ${index + 1}`}
                  className={`${iconButton} hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400`}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-base-content/70">
                  Start
                  <input
                    type="time"
                    value={entry.startTime || ""}
                    onChange={(event) => onChangeEffective(index, "startTime", event.target.value)}
                    className={inputClasses}
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-base-content/70">
                  End
                  <input
                    type="time"
                    value={entry.endTime || ""}
                    onChange={(event) => onChangeEffective(index, "endTime", event.target.value)}
                    className={inputClasses}
                  />
                </label>
              </div>
            </div>
          ))}

          <button type="button" onClick={onAddEffective} className={`${secondaryButton} w-full`}>
            <Plus size={16} aria-hidden="true" />
            Add entry for this date
          </button>
        </div>

        <div className="space-y-2 border-t border-base-300 pt-4">
          <button type="button" onClick={onSaveOverride} className={`${primaryButton} w-full`}>
            Save changes for this date
          </button>

          {scheduleSource === "override" && (
            <button type="button" onClick={onRestoreWeekly} className={`${secondaryButton} w-full`}>
              Go back to weekly routine
            </button>
          )}

          <p className="text-xs text-base-content/60">
            Saving with no entries leaves this date empty. To remove the change, go back to the weekly routine.
          </p>
        </div>
      </section>
    </div>
  );
}
