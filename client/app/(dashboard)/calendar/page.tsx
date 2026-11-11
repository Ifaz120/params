"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  BookOpen,
  BriefcaseBusiness,
  ClipboardList,
  CalendarClock,
  Clock3,
  LoaderCircle,
  X,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

type CalendarEvent = {
  id: string;
  relatedId: string;
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  source: "calendar" | "routine" | "assignment" | "work";
  category: string;
  color: string;
  status: string | null;
  priority?: string;
  routineType?: string;
  scheduleSource?: string;
  durationHours?: number;
  hourlyRate?: number;
};

type CalendarResponse = {
  success: boolean;
  count: number;
  events: CalendarEvent[];
};

type EventCategory = "all" | "study" | "work" | "tasks" | "personal";

type CreateEventResponse = {
  success: boolean;
  message: string;
  event: CalendarEvent;
};

const filters: {
  id: EventCategory;
  label: string;
  color: string;
}[] = [
  { id: "all", label: "All events", color: "bg-violet-400" },
  { id: "study", label: "Study", color: "bg-violet-400" },
  { id: "work", label: "Work", color: "bg-emerald-400" },
  { id: "tasks", label: "Tasks", color: "bg-amber-400" },
  { id: "personal", label: "Personal", color: "bg-sky-400" },
];

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMonthRange(date: Date) {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  return {
    startDate: getDateKey(firstDay),
    endDate: getDateKey(lastDay),
  };
}

function formatMonth(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function formatSelectedDate(date: string) {
  const parsed = new Date(`${date}T12:00:00`);

  return parsed.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(time: string) {
  if (!time) return "";

  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function getEventFilter(event: CalendarEvent): EventCategory {
  if (event.source === "work") return "work";
  if (event.source === "assignment") return "tasks";

  if (event.source === "routine") return "study";

  return "personal";
}

function getEventStyle(event: CalendarEvent) {
  if (event.source === "work") {
    return {
      dot: "bg-emerald-400",
      background: "bg-emerald-400/10",
      border: "border-emerald-400/20",
      text: "text-emerald-300",
      icon: BriefcaseBusiness,
    };
  }

  if (event.source === "assignment") {
    return {
      dot: "bg-amber-400",
      background: "bg-amber-400/10",
      border: "border-amber-400/20",
      text: "text-amber-300",
      icon: ClipboardList,
    };
  }

  if (event.source === "routine") {
    return {
      dot: "bg-violet-400",
      background: "bg-violet-400/10",
      border: "border-violet-400/20",
      text: "text-violet-300",
      icon: BookOpen,
    };
  }

  return {
    dot: "bg-sky-400",
    background: "bg-sky-400/10",
    border: "border-sky-400/20",
    text: "text-sky-300",
    icon: CalendarClock,
  };
}

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(getDateKey(new Date()));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [activeFilter, setActiveFilter] = useState<EventCategory>("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    date: getDateKey(new Date()),
    startTime: "",
    endTime: "",
    allDay: true,
    category: "personal",
  });

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { startDate, endDate } = getMonthRange(currentMonth);

      const response = await apiRequest<CalendarResponse>(
        `/calendar?startDate=${startDate}&endDate=${endDate}`
      );

      setEvents(response.events || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load calendar events."
      );
    } finally {
      setLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const visibleEvents = useMemo(() => {
    if (activeFilter === "all") return events;

    return events.filter(
      (event) => getEventFilter(event) === activeFilter
    );
  }, [events, activeFilter]);

  const selectedDayEvents = useMemo(() => {
    return visibleEvents
      .filter((event) => event.date === selectedDate)
      .sort((a, b) => {
        return (a.startTime || "").localeCompare(b.startTime || "");
      });
  }, [visibleEvents, selectedDate]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const totalCells = Math.ceil(
      (firstWeekday + daysInMonth) / 7
    ) * 7;

    return Array.from({ length: totalCells }, (_, index) => {
      const dayNumber = index - firstWeekday + 1;
      const date = new Date(year, month, dayNumber);

      return {
        date,
        dateKey: getDateKey(date),
        dayNumber: date.getDate(),
        isCurrentMonth: date.getMonth() === month,
      };
    });
  }, [currentMonth]);

  const todayKey = getDateKey(new Date());

  const goToPreviousMonth = () => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() - 1,
        1
      )
    );
  };

  const goToNextMonth = () => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1,
        1
      )
    );
  };

  const goToToday = () => {
    const today = new Date();

    setCurrentMonth(
      new Date(today.getFullYear(), today.getMonth(), 1)
    );

    setSelectedDate(getDateKey(today));
  };

  const openCreateForm = () => {
    setFormData({
      title: "",
      description: "",
      date: selectedDate,
      startTime: "",
      endTime: "",
      allDay: true,
      category: "personal",
    });

    setFormError("");
    setShowCreateForm(true);
  };

  const handleCreateEvent = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    setFormError("");

    if (!formData.title.trim()) {
      setFormError("Please enter an event title.");
      return;
    }

    if (
      !formData.allDay &&
      Boolean(formData.startTime) !== Boolean(formData.endTime)
    ) {
      setFormError("Please provide both start and end times.");
      return;
    }

    if (
      !formData.allDay &&
      formData.startTime &&
      formData.endTime <= formData.startTime
    ) {
      setFormError("End time must be later than start time.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        date: formData.date,
        startTime: formData.allDay ? "" : formData.startTime,
        endTime: formData.allDay ? "" : formData.endTime,
        allDay: formData.allDay,
        category: formData.category,
      };

      await apiRequest<CreateEventResponse>("/calendar-events", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setShowCreateForm(false);

      const createdDate = formData.date;
      const [year, month] = createdDate.split("-").map(Number);

      setCurrentMonth(new Date(year, month - 1, 1));
      setSelectedDate(createdDate);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Failed to create event."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen space-y-6 pb-10 text-base-content">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-base-content/50">
            Your schedule, all in one place.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="btn border-0 bg-violet-600 text-white shadow-lg shadow-violet-900/20 hover:bg-violet-500"
        >
          <Plus size={18} />
          Add event
        </button>
      </div>

      {/* Calendar and agenda */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Month calendar */}
        <section className="min-w-0 rounded-2xl border border-base-content/10 bg-base-100 p-4 shadow-xl shadow-black/5 sm:p-5">
          {/* Month navigation */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                {formatMonth(currentMonth)}
              </h2>
              <p className="mt-1 text-xs text-base-content/40">
                Select a date to view its agenda
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={goToToday}
                className="btn btn-sm border-base-content/10 bg-base-200/60 hover:bg-base-200"
              >
                Today
              </button>

              <button
                onClick={goToPreviousMonth}
                className="btn btn-square btn-sm border-base-content/10 bg-base-200/60 hover:bg-base-200"
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                onClick={goToNextMonth}
                className="btn btn-square btn-sm border-base-content/10 bg-base-200/60 hover:bg-base-200"
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Weekday headings */}
          <div className="grid grid-cols-7 border-b border-base-content/10 pb-3">
            {weekdays.map((day) => (
              <div
                key={day}
                className="text-center text-xs font-semibold text-base-content/40"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7">
            {calendarDays.map((day) => {
              const dayEvents = visibleEvents.filter(
                (event) => event.date === day.dateKey
              );

              const isSelected = selectedDate === day.dateKey;
              const isToday = todayKey === day.dateKey;

              return (
                <button
                  key={day.dateKey}
                  onClick={() => setSelectedDate(day.dateKey)}
                  className={`group flex min-h-[92px] min-w-0 flex-col items-center gap-2 border-b border-r border-base-content/[0.06] p-1.5 text-left transition-colors sm:min-h-[112px] sm:items-stretch sm:p-2
                    ${!day.isCurrentMonth ? "opacity-35" : ""}
                    ${isSelected ? "bg-violet-500/[0.09]" : "hover:bg-base-200/50"}
                  `}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium
                      ${
                        isToday
                          ? "bg-violet-600 text-white"
                          : isSelected
                            ? "bg-violet-500/20 text-violet-300"
                            : "text-base-content/70"
                      }
                    `}
                  >
                    {day.dayNumber}
                  </span>

                  {/* Event indicators */}
                  <div className="flex w-full flex-wrap justify-center gap-1 sm:hidden">
                    {dayEvents.slice(0, 4).map((event, index) => (
                      <span
                        key={`${event.source}-${event.date}-${event.id}-${index}`}
                        className={`h-1.5 w-1.5 rounded-full ${getEventStyle(event).dot}`}
                      />
                    ))}
                  </div>

                  {/* Event labels on larger screens */}
                  <div className="hidden w-full space-y-1 overflow-hidden sm:block">
                    {dayEvents.slice(0, 2).map((event, index) => {
                      const style = getEventStyle(event);

                      return (
                        <div
                          key={`${event.source}-${event.date}-${event.id}-${index}`}
                          className={`truncate rounded px-1.5 py-1 text-[10px] font-medium ${style.background} ${style.text}`}
                        >
                          {event.title}
                        </div>
                      );
                    })}

                    {dayEvents.length > 2 && (
                      <p className="px-1 text-[10px] text-base-content/40">
                        +{dayEvents.length - 2} more
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
            {filters.slice(1).map((filter) => (
              <div
                key={filter.id}
                className="flex items-center gap-2 text-xs text-base-content/50"
              >
                <span
                  className={`h-2 w-2 rounded-full ${filter.color}`}
                />
                {filter.label}
              </div>
            ))}
          </div>
        </section>

        {/* Agenda panel */}
        <aside className="rounded-2xl border border-base-content/10 bg-base-100 p-4 shadow-xl shadow-black/5 sm:p-5">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-400">
              Daily agenda
            </p>

            <h2 className="mt-2 text-lg font-semibold">
              {formatSelectedDate(selectedDate)}
            </h2>

            <p className="mt-1 text-xs text-base-content/40">
              {selectedDayEvents.length} event
              {selectedDayEvents.length !== 1 ? "s" : ""} scheduled
            </p>
          </div>

          {/* Event filters */}
          <div className="mb-5 flex flex-wrap gap-1.5">
            {filters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => setActiveFilter(filter.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors
                  ${
                    activeFilter === filter.id
                      ? "bg-violet-500/15 text-violet-300"
                      : "bg-base-200/60 text-base-content/50 hover:bg-base-200"
                  }
                `}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex min-h-48 items-center justify-center">
              <LoaderCircle
                className="animate-spin text-violet-400"
                size={28}
              />
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="rounded-xl border border-error/20 bg-error/5 p-4 text-sm text-error">
              {error}

              <button
                onClick={loadEvents}
                className="mt-3 block font-semibold underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && selectedDayEvents.length === 0 && (
            <div className="flex min-h-48 flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-2xl bg-base-200/70 p-4">
                <CalendarDays
                  size={25}
                  className="text-base-content/40"
                />
              </div>

              <p className="font-medium">Nothing scheduled</p>
              <p className="mt-1 text-xs text-base-content/40">
                Enjoy your free time or add a new event.
              </p>

              <button
                onClick={openCreateForm}
                className="mt-4 text-sm font-semibold text-violet-400 hover:text-violet-300"
              >
                + Add an event
              </button>
            </div>
          )}

          {/* Agenda events */}
          {!loading && !error && selectedDayEvents.length > 0 && (
            <div className="space-y-3">
              {selectedDayEvents.map((event, index) => {
                const style = getEventStyle(event);
                const Icon = style.icon;

                return (
                  <div
                    key={`${event.source}-${event.date}-${event.id}-${index}`}
                    className={`rounded-xl border p-3 ${style.background} ${style.border}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`rounded-lg bg-base-100/70 p-2 ${style.text}`}>
                        <Icon size={17} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold">
                          {event.title}
                        </p>

                        <p className={`mt-1 text-[11px] font-medium capitalize ${style.text}`}>
                          {event.source === "routine"
                            ? `${event.routineType} routine`
                            : event.source === "assignment"
                              ? `${event.category} task`
                              : event.source === "work"
                                ? "Work shift"
                                : event.category}
                        </p>

                        {event.startTime && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-base-content/50">
                            <Clock3 size={12} />
                            {formatTime(event.startTime)}
                            {event.endTime &&
                              ` – ${formatTime(event.endTime)}`}
                          </div>
                        )}

                        {event.allDay && (
                          <p className="mt-2 text-xs text-base-content/50">
                            All day
                          </p>
                        )}

                        {event.description && (
                          <p className="mt-2 break-words text-xs leading-relaxed text-base-content/50">
                            {event.description}
                          </p>
                        )}

                        {event.status && (
                          <p className="mt-2 text-[11px] capitalize text-base-content/50">
                            Status: {event.status}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            onClick={openCreateForm}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-base-content/15 py-3 text-sm font-medium text-base-content/50 transition-colors hover:border-violet-400/40 hover:text-violet-300"
          >
            <Plus size={16} />
            Add independent event
          </button>
        </aside>
      </div>

      {/* Create event dialog */}
      {showCreateForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) {
              setShowCreateForm(false);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-base-content/10 bg-base-100 p-5 shadow-2xl sm:p-6">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">
                  Create event
                </h2>
                <p className="mt-1 text-xs text-base-content/45">
                  Add something to your personal calendar.
                </p>
              </div>

              <button
                onClick={() => setShowCreateForm(false)}
                disabled={saving}
                className="btn btn-circle btn-sm btn-ghost"
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Event title
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g. Dentist appointment"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      title: e.target.value,
                    })
                  }
                  className="input input-bordered w-full bg-base-200/50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Additional details..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
                  }
                  className="textarea textarea-bordered w-full bg-base-200/50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      date: e.target.value,
                    })
                  }
                  className="input input-bordered w-full bg-base-200/50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Category
                </label>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      category: e.target.value,
                    })
                  }
                  className="select select-bordered w-full bg-base-200/50"
                >
                  <option value="personal">Personal</option>
                  <option value="meeting">Meeting</option>
                  <option value="appointment">Appointment</option>
                  <option value="birthday">Birthday</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-base-200/50 p-3">
                <input
                  type="checkbox"
                  checked={formData.allDay}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      allDay: e.target.checked,
                      startTime: "",
                      endTime: "",
                    })
                  }
                  className="checkbox checkbox-primary checkbox-sm"
                />
                <span className="text-sm font-medium">
                  All-day event
                </span>
              </label>

              {!formData.allDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Start time
                    </label>
                    <input
                      type="time"
                      value={formData.startTime}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          startTime: e.target.value,
                        })
                      }
                      className="input input-bordered w-full bg-base-200/50"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      End time
                    </label>
                    <input
                      type="time"
                      value={formData.endTime}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          endTime: e.target.value,
                        })
                      }
                      className="input input-bordered w-full bg-base-200/50"
                    />
                  </div>
                </div>
              )}

              {formError && (
                <div className="rounded-lg border border-error/20 bg-error/5 p-3 text-sm text-error">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowCreateForm(false)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="btn border-0 bg-violet-600 text-white hover:bg-violet-500"
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Create event"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
