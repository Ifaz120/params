"use client";

import { CalendarDays, ChevronRight, Plus } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import { useFormatters } from "@/hooks/useFormatters";
import {
  type CalendarEvent,
  eventKey,
  formatTimeRange,
  getEventColor,
  getSourceLabel,
  isAllDay,
} from "../_lib";

type AgendaProps = {
  selectedDate: string;
  isToday: boolean;
  events: CalendarEvent[];
  loading: boolean;
  loadError: boolean;
  filtered: boolean;
  onAdd: () => void;
  onOpen: (event: CalendarEvent) => void;
};

// The right-hand column (below the month on phones): the one bold card for the
// selected day, the Add event button, and that day's list.
export default function Agenda({
  selectedDate,
  isToday,
  events,
  loading,
  loadError,
  filtered,
  onAdd,
  onOpen,
}: AgendaProps) {
  const { formatAgendaDate } = useFormatters();
  const count = events.length;

  return (
    <div className="space-y-5 xl:sticky xl:top-6">
      <section
        aria-label="Selected day"
        data-tour="calendar-day"
        className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
      >
        <p className="text-sm font-medium text-primary-content/80">
          {isToday ? "Today" : "Selected day"}
        </p>
        <h2 className="mt-1 text-[clamp(1.375rem,6vw,1.75rem)] font-bold leading-tight tracking-tight [overflow-wrap:anywhere]">
          {formatAgendaDate(selectedDate)}
        </h2>
        <p className="mt-2 text-sm text-primary-content/90" aria-live="polite">
          {loading
            ? "Loading…"
            : loadError
              ? "Unavailable"
              : count === 0
                ? "Nothing scheduled"
                : `${count} ${count === 1 ? "item" : "items"} scheduled`}
        </p>
      </section>

      <button
        type="button"
        onClick={onAdd}
        data-tour="calendar-add"
        className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
      >
        <Plus size={18} aria-hidden="true" />
        Add event
      </button>

      <section
        aria-label="Agenda"
        className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
      >
        {loading ? (
          <ul aria-hidden="true" className="divide-y divide-base-300">
            {[0, 1, 2].map((item) => (
              <li key={item} className="flex items-center gap-3 px-4 py-4">
                <div className="h-4 w-12 animate-pulse rounded bg-base-200 motion-reduce:animate-none" />
                <div className="h-4 flex-1 animate-pulse rounded bg-base-200 motion-reduce:animate-none" />
              </li>
            ))}
          </ul>
        ) : loadError ? (
          <p className="p-6 text-center text-sm text-base-content/60">
            This day will show here once the calendar loads.
          </p>
        ) : count === 0 ? (
          <div className="p-4">
            <EmptyState
              title={filtered ? "Nothing in this filter" : "Nothing scheduled"}
              description={
                filtered
                  ? "Try All to see everything on this day."
                  : "There are no events on this day."
              }
              icon={<CalendarDays size={24} />}
            />
          </div>
        ) : (
          <ul className="divide-y divide-base-300">
            {events.map((event, index) => (
              <li key={eventKey(event, index)}>
                <button
                  type="button"
                  onClick={() => onOpen(event)}
                  className="flex min-h-[4.25rem] w-full items-stretch gap-3 px-4 py-3 text-left transition-colors hover:bg-base-200/60 active:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                >
                  <div className="w-14 shrink-0 text-xs tabular-nums text-base-content/70">
                    {isAllDay(event) ? (
                      <span className="font-medium">All day</span>
                    ) : (
                      <>
                        <span className="block font-semibold text-base-content">
                          {event.startTime}
                        </span>
                        <span className="block">{event.endTime}</span>
                      </>
                    )}
                  </div>

                  <span
                    aria-hidden="true"
                    className={`w-1 shrink-0 rounded-full ${getEventColor(event)}`}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere]">
                      {event.title}
                    </p>
                    <p className="mt-0.5 text-xs capitalize text-base-content/70">
                      <span className="sr-only">{formatTimeRange(event)}. </span>
                      {getSourceLabel(event)}
                      {event.courseName ? ` · ${event.courseName}` : ""}
                    </p>
                  </div>

                  <ChevronRight
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 self-center text-base-content/40"
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
