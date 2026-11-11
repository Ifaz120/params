
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Clock,
  MapPin,
  Pencil,
  Trash2,
  X,
  Check,
  Loader2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type CalendarEvent = {
  id: string;
  _id?: string;
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  endTime?: string;
  allDay?: boolean;
  category?: string;
  color?: string;
  source: "calendar" | "work" | "assignment" | "routine";
  status?: string;
  courseName?: string;
};

type EventForm = {
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  category: string;
  color: string;
};

type CalendarResponse = {
  success: boolean;
  events: CalendarEvent[];
};

const emptyForm: EventForm = {
  title: "",
  description: "",
  date: "",
  startTime: "",
  endTime: "",
  allDay: true,
  category: "personal",
  color: "violet",
};

const filters = [
  { label: "All", value: "all" },
  { label: "Study", value: "study" },
  { label: "Work", value: "work" },
  { label: "Tasks", value: "tasks" },
  { label: "Personal", value: "personal" },
];

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthRange(date: Date) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);

  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());

  const end = new Date(last);
  end.setDate(last.getDate() + (6 - last.getDay()));

  return {
    startDate: dateKey(start),
    endDate: dateKey(end),
  };
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function getEventFilter(event: CalendarEvent) {
  if (event.source === "work") return "work";
  if (event.source === "assignment") return "tasks";
  if (event.source === "routine") return "study";
  return "personal";
}

function getEventColor(event: CalendarEvent) {
  if (event.source === "work") return "bg-blue-400";
  if (event.source === "assignment") return "bg-amber-400";
  if (event.source === "routine") return "bg-emerald-400";

  switch (event.color || event.category) {
    case "blue":
    case "meeting":
      return "bg-blue-400";
    case "green":
      return "bg-emerald-400";
    case "red":
    case "birthday":
      return "bg-rose-400";
    case "amber":
    case "appointment":
      return "bg-amber-400";
    default:
      return "bg-violet-400";
  }
}

function getSourceLabel(event: CalendarEvent) {
  if (event.source === "work") return "Work shift";
  if (event.source === "assignment") return "Task";
  if (event.source === "routine") return "Study routine";
  return event.category || "Personal";
}

export default function CalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [activeFilter, setActiveFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [selectedEvent, setSelectedEvent] =
    useState<CalendarEvent | null>(null);

  const [editingEvent, setEditingEvent] =
    useState<CalendarEvent | null>(null);

  const [form, setForm] = useState<EventForm>(emptyForm);

  const monthRange = useMemo(
    () => getMonthRange(currentMonth),
    [currentMonth]
  );

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<CalendarResponse>(
        `/calendar?startDate=${monthRange.startDate}&endDate=${monthRange.endDate}`
      );

      setEvents(response.events || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load calendar."
      );
    } finally {
      setLoading(false);
    }
  }, [monthRange.startDate, monthRange.endDate]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const visibleEvents = useMemo(() => {
    if (activeFilter === "all") return events;

    return events.filter(
      (event) => getEventFilter(event) === activeFilter
    );
  }, [events, activeFilter]);

  const monthDays = useMemo(() => {
    const start = new Date(`${monthRange.startDate}T12:00:00`);
    const end = new Date(`${monthRange.endDate}T12:00:00`);
    const days: Date[] = [];

    for (
      const current = new Date(start);
      current <= end;
      current.setDate(current.getDate() + 1)
    ) {
      days.push(new Date(current));
    }

    return days;
  }, [monthRange.startDate, monthRange.endDate]);

  const selectedDayEvents = useMemo(
    () =>
      visibleEvents
        .filter((event) => event.date === selectedDate)
        .sort((a, b) =>
          (a.startTime || "").localeCompare(b.startTime || "")
        ),
    [visibleEvents, selectedDate]
  );

  function changeMonth(amount: number) {
    setCurrentMonth(
      (previous) =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() + amount,
          1
        )
    );
  }

  function goToToday() {
    const today = new Date();
    setCurrentMonth(today);
    setSelectedDate(dateKey(today));
  }

  function openCreateForm() {
    setEditingEvent(null);
    setForm({
      ...emptyForm,
      date: selectedDate,
    });
    setFormOpen(true);
  }

  function openEditForm(event: CalendarEvent) {
    setEditingEvent(event);
    setForm({
      title: event.title,
      description: event.description || "",
      date: event.date,
      startTime: event.startTime || "",
      endTime: event.endTime || "",
      allDay: Boolean(event.allDay),
      category: event.category || "personal",
      color: event.color || "violet",
    });
    setDetailsOpen(false);
    setFormOpen(true);
  }

  function openEventDetails(event: CalendarEvent) {
    setSelectedEvent(event);
    setDetailsOpen(true);
  }

  async function handleSaveEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.title.trim() || !form.date) {
      setError("Please provide an event title and date.");
      return;
    }

    if (
      !form.allDay &&
      (!form.startTime || !form.endTime)
    ) {
      setError("Please provide both start and end times.");
      return;
    }

    if (
      !form.allDay &&
      form.startTime >= form.endTime
    ) {
      setError("End time must be later than start time.");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      startTime: form.allDay ? "" : form.startTime,
      endTime: form.allDay ? "" : form.endTime,
    };

    try {
      if (editingEvent) {
        const id = editingEvent._id || editingEvent.id;

        await apiRequest(`/calendar-events/${id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/calendar-events", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setFormOpen(false);
      setEditingEvent(null);
      setCurrentMonth(
        new Date(
          Number(form.date.slice(0, 4)),
          Number(form.date.slice(5, 7)) - 1,
          1
        )
      );
      setSelectedDate(form.date);

      await loadEvents();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save event."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEvent() {
    if (!selectedEvent || selectedEvent.source !== "calendar") return;

    setSaving(true);
    setError("");

    try {
      const id = selectedEvent._id || selectedEvent.id;

      await apiRequest(`/calendar-events/${id}`, {
        method: "DELETE",
      });

      setDeleteOpen(false);
      setDetailsOpen(false);
      setSelectedEvent(null);

      await loadEvents();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete event."
      );
    } finally {
      setSaving(false);
    }
  }

  const monthLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-violet-400">Plan your days</p>
          <h1 className="mt-1 text-3xl font-bold text-white">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-gray-400">
            Keep track of your schedule, work and important events.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
        >
          <Plus size={18} />
          Add event
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => setActiveFilter(filter.value)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              activeFilter === filter.value
                ? "bg-violet-600 text-white"
                : "border border-white/10 bg-[#111119] text-gray-400 hover:border-violet-500/40 hover:text-white"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Calendar + Agenda */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.9fr)]">
        <section className="rounded-2xl border border-white/10 bg-[#111119] p-4 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {monthLabel}
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Select a day to see its agenda.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={goToToday}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/5"
              >
                Today
              </button>
              <button
                onClick={() => changeMonth(-1)}
                className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/5"
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => changeMonth(1)}
                className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/5"
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {weekdays.map((day) => (
              <div
                key={day}
                className="py-2 text-center text-xs font-medium text-gray-500"
              >
                {day}
              </div>
            ))}

            {monthDays.map((day) => {
              const key = dateKey(day);
              const isCurrentMonth =
                day.getMonth() === currentMonth.getMonth();
              const isSelected = key === selectedDate;
              const isToday = key === dateKey(new Date());

              const dayEvents = visibleEvents.filter(
                (event) => event.date === key
              );

              return (
                <button
                  key={key}
                  onClick={() => setSelectedDate(key)}
                  className={`flex min-h-[76px] flex-col items-center rounded-xl border p-2 transition sm:min-h-[100px] ${
                    isSelected
                      ? "border-violet-500/60 bg-violet-500/10"
                      : "border-transparent hover:border-white/10 hover:bg-white/[0.03]"
                  } ${!isCurrentMonth ? "opacity-30" : ""}`}
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                      isToday
                        ? "bg-violet-600 font-bold text-white"
                        : isSelected
                          ? "text-violet-300"
                          : "text-gray-300"
                    }`}
                  >
                    {day.getDate()}
                  </span>

                  <div className="mt-2 flex max-w-full flex-wrap justify-center gap-1">
                    {dayEvents.slice(0, 4).map((event, index) => (
                      <span
                        key={`${event.source}-${event.date}-${event.id}-${index}`}
                        className={`h-1.5 w-1.5 rounded-full ${getEventColor(event)}`}
                      />
                    ))}
                    {dayEvents.length > 4 && (
                      <span className="text-[9px] text-gray-500">
                        +{dayEvents.length - 4}
                      </span>
                    )}
                  </div>

                  {dayEvents.length > 0 && (
                    <span className="mt-1 hidden text-[10px] text-gray-500 sm:block">
                      {dayEvents.length} event
                      {dayEvents.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-4 border-t border-white/5 pt-4">
            {[
              ["bg-emerald-400", "Study"],
              ["bg-blue-400", "Work"],
              ["bg-amber-400", "Tasks"],
              ["bg-violet-400", "Personal"],
            ].map(([color, label]) => (
              <div
                key={label}
                className="flex items-center gap-2 text-xs text-gray-400"
              >
                <span className={`h-2 w-2 rounded-full ${color}`} />
                {label}
              </div>
            ))}
          </div>
        </section>

        {/* Agenda */}
        <section className="rounded-2xl border border-white/10 bg-[#111119] p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-violet-400">
                Daily agenda
              </p>
              <h2 className="mt-2 text-lg font-semibold text-white">
                {formatDate(selectedDate)}
              </h2>
            </div>
            <button
              onClick={openCreateForm}
              className="rounded-lg border border-white/10 p-2 text-gray-300 transition hover:border-violet-500/40 hover:text-violet-300"
              aria-label="Add event"
            >
              <Plus size={18} />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12 text-gray-500">
              <Loader2 className="animate-spin" size={22} />
            </div>
          ) : selectedDayEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <CalendarDays
                size={28}
                className="mx-auto text-gray-600"
              />
              <p className="mt-3 text-sm text-gray-400">
                Nothing scheduled for this day.
              </p>
              <button
                onClick={openCreateForm}
                className="mt-3 text-sm text-violet-400 hover:text-violet-300"
              >
                Add an event
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedDayEvents.map((event, index) => (
                <button
                  key={`${event.source}-${event.date}-${event.id}-${index}`}
                  onClick={() => openEventDetails(event)}
                  className="flex w-full gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-left transition hover:border-violet-500/30 hover:bg-white/[0.04]"
                >
                  <div
                    className={`mt-1 w-1 shrink-0 self-stretch rounded-full ${getEventColor(event)}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-white">
                        {event.title}
                      </p>
                      <ChevronRight
                        size={16}
                        className="shrink-0 text-gray-600"
                      />
                    </div>
                    <p className="mt-1 text-xs capitalize text-gray-500">
                      {getSourceLabel(event)}
                    </p>
                    <p className="mt-2 text-xs text-gray-400">
                      {event.allDay || (!event.startTime && !event.endTime)
                        ? "All day"
                        : `${event.startTime} – ${event.endTime}`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEvent}
            className="my-8 w-full max-w-lg rounded-2xl border border-white/10 bg-[#15151f] p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  {editingEvent ? "Edit event" : "Create event"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add something to your calendar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Event title
                </label>
                <input
                  required
                  maxLength={100}
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  placeholder="e.g. Team meeting"
                  className="w-full rounded-xl border border-white/10 bg-[#0c0c13] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Add some details..."
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#0c0c13] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Date
                </label>
                <input
                  required
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0c0c13] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={form.allDay}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      allDay: e.target.checked,
                      startTime: "",
                      endTime: "",
                    })
                  }
                  className="checkbox checkbox-sm checkbox-primary"
                />
                All-day event
              </label>

              {!form.allDay && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      Start time
                    </label>
                    <input
                      required
                      type="time"
                      value={form.startTime}
                      onChange={(e) =>
                        setForm({ ...form, startTime: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0c0c13] px-3 py-3 text-sm text-white outline-none focus:border-violet-500"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-gray-300">
                      End time
                    </label>
                    <input
                      required
                      type="time"
                      value={form.endTime}
                      onChange={(e) =>
                        setForm({ ...form, endTime: e.target.value })
                      }
                      className="w-full rounded-xl border border-white/10 bg-[#0c0c13] px-3 py-3 text-sm text-white outline-none focus:border-violet-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0c0c13] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                >
                  <option value="personal">Personal</option>
                  <option value="meeting">Meeting</option>
                  <option value="appointment">Appointment</option>
                  <option value="birthday">Birthday</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Color
                </label>
                <select
                  value={form.color}
                  onChange={(e) =>
                    setForm({ ...form, color: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0c0c13] px-4 py-3 text-sm text-white outline-none focus:border-violet-500"
                >
                  <option value="violet">Violet</option>
                  <option value="blue">Blue</option>
                  <option value="green">Green</option>
                  <option value="amber">Amber</option>
                  <option value="red">Red</option>
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {editingEvent ? "Save changes" : "Create event"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Event details modal */}
      {detailsOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15151f] p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div className="flex items-start gap-3">
                <span
                  className={`mt-1 h-3 w-3 rounded-full ${getEventColor(selectedEvent)}`}
                />
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    {selectedEvent.title}
                  </h2>
                  <p className="mt-1 text-xs capitalize text-gray-500">
                    {getSourceLabel(selectedEvent)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDetailsOpen(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-gray-300">
                <CalendarDays size={17} className="text-violet-400" />
                {formatDate(selectedEvent.date)}
              </div>

              <div className="flex items-center gap-3 text-sm text-gray-300">
                <Clock size={17} className="text-violet-400" />
                {selectedEvent.allDay ||
                (!selectedEvent.startTime && !selectedEvent.endTime)
                  ? "All day"
                  : `${selectedEvent.startTime} – ${selectedEvent.endTime}`}
              </div>

              {selectedEvent.description && (
                <div className="rounded-xl bg-white/[0.03] p-4">
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-gray-500">
                    Description
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
                    {selectedEvent.description}
                  </p>
                </div>
              )}

              {selectedEvent.status && (
                <p className="text-sm text-gray-400">
                  Status:{" "}
                  <span className="capitalize text-gray-200">
                    {selectedEvent.status}
                  </span>
                </p>
              )}
            </div>

            <div className="mt-7 flex flex-wrap justify-end gap-2">
              {selectedEvent.source === "calendar" ? (
                <>
                  <button
                    onClick={() => setDeleteOpen(true)}
                    className="mr-auto flex items-center gap-2 rounded-xl border border-rose-500/20 px-4 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                  <button
                    onClick={() => openEditForm(selectedEvent)}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-500"
                  >
                    <Pencil size={16} />
                    Edit event
                  </button>
                </>
              ) : (
                <p className="mr-auto text-xs text-gray-500">
                  Manage this item from its original section.
                </p>
              )}

              <button
                onClick={() => setDetailsOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteOpen && selectedEvent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#15151f] p-6 shadow-2xl">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-400">
              <Trash2 size={20} />
            </div>

            <h2 className="text-lg font-semibold text-white">
              Delete this event?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-400">
              <span className="text-gray-200">
                {selectedEvent.title}
              </span>{" "}
              will be permanently deleted from your calendar.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteOpen(false)}
                disabled={saving}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteEvent}
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <Check size={15} />
                )}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
