"use client";

import { useFormatters } from "@/hooks/useFormatters";
import {
  type CalendarEvent,
  dateKey,
  eventKey,
  getEventColor,
  legend,
  sortByTime,
  weekdays,
} from "../_lib";

type MonthGridProps = {
  days: Date[];
  currentMonth: Date;
  selectedDate: string;
  eventsByDay: Map<string, CalendarEvent[]>;
  onSelect: (key: string) => void;
  // True while a new month loads: keep the grid, soften it.
  refreshing?: boolean;
};

// Month view. On phones each day is a 44px-wide tap target with up to three
// colour dots; from `sm` up the cells are taller and show event titles.
export default function MonthGrid({
  days,
  currentMonth,
  selectedDate,
  eventsByDay,
  onSelect,
  refreshing = false,
}: MonthGridProps) {
  const { now, formatLongDate } = useFormatters();
  const todayKey = dateKey(now());

  return (
    <div>
      <div
        aria-busy={refreshing}
        className={`grid grid-cols-7 gap-0.5 transition-opacity sm:gap-1 ${
          refreshing ? "opacity-60" : ""
        }`}
      >
        {weekdays.map((day) => (
          <div
            key={day}
            aria-hidden="true"
            className="py-2 text-center text-xs font-medium text-base-content/60"
          >
            {day}
          </div>
        ))}

        {days.map((day) => {
          const key = dateKey(day);
          const inMonth = day.getMonth() === currentMonth.getMonth();
          const selected = key === selectedDate;
          const isToday = key === todayKey;
          const dayEvents = (eventsByDay.get(key) ?? [])
            .slice()
            .sort(sortByTime);
          const count = dayEvents.length;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-pressed={selected}
              aria-current={isToday ? "date" : undefined}
              aria-label={`${formatLongDate(key)}, ${
                count === 0 ? "nothing scheduled" : `${count} ${count === 1 ? "item" : "items"}`
              }`}
              className={`press flex min-h-[3.25rem] min-w-0 flex-col items-center rounded-xl border px-0.5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-24 sm:px-1.5 sm:py-2 ${
                selected
                  ? "border-primary/60 bg-primary/10"
                  : "border-transparent hover:bg-base-200"
              } ${inMonth ? "" : "opacity-50"}`}
            >
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 items-center justify-center rounded-full text-sm tabular-nums ${
                  isToday
                    ? "bg-primary font-bold text-primary-content"
                    : selected
                      ? "font-semibold text-primary"
                      : "text-base-content/80"
                }`}
              >
                {day.getDate()}
              </span>

              {/* Phones: dots */}
              {count > 0 && (
                <span
                  aria-hidden="true"
                  className="mt-1 flex items-center justify-center gap-0.5 sm:hidden"
                >
                  {dayEvents.slice(0, 3).map((event, index) => (
                    <span
                      key={eventKey(event, index)}
                      className={`h-1.5 w-1.5 rounded-full ${getEventColor(event)}`}
                    />
                  ))}
                  {count > 3 && (
                    <span className="ml-0.5 text-[0.625rem] leading-none text-base-content/60">
                      +{count - 3}
                    </span>
                  )}
                </span>
              )}

              {/* Wider screens: the first two titles */}
              {count > 0 && (
                <span
                  aria-hidden="true"
                  className="mt-1.5 hidden w-full min-w-0 flex-col gap-1 sm:flex"
                >
                  {dayEvents.slice(0, 2).map((event, index) => (
                    <span
                      key={eventKey(event, index)}
                      className="flex min-w-0 items-center gap-1 text-left text-[0.6875rem] leading-tight text-base-content/80"
                    >
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${getEventColor(event)}`}
                      />
                      <span className="truncate">{event.title}</span>
                    </span>
                  ))}
                  {count > 2 && (
                    <span className="text-left text-[0.6875rem] leading-tight text-base-content/60">
                      +{count - 2} more
                    </span>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-base-300 pt-3">
        {legend.map(({ dot, label }) => (
          <li
            key={label}
            className="flex items-center gap-2 text-xs text-base-content/70"
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${dot}`}
            />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
