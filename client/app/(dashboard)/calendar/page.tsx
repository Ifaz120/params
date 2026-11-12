
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  Clock,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FormField from "@/components/ui/form-field";
import SubmitButton from "@/components/ui/submit-button";
import LoadingState from "@/components/ui/loading-state";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import { notify } from "@/lib/notifications";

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

const inputClass =
  "w-full rounded-xl border border-base-300 bg-base-200 px-4 py-3 text-sm text-base-content outline-none transition placeholder:text-base-content/40 focus:border-violet-500";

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
  return { startDate: dateKey(start), endDate: dateKey(end) };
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
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [form, setForm] = useState<EventForm>(emptyForm);

  const monthRange = useMemo(
    () => getMonthRange(currentMonth),
    [currentMonth]
  );

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await apiRequest<CalendarResponse>(
        `/calendar?startDate=${monthRange.startDate}&endDate=${monthRange.endDate}`
      );
      setEvents(response.events || []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load calendar.";
      setLoadError(message);
      notify.error(message);
    } finally {
      setLoading(false);
    }
  }, [monthRange.startDate, monthRange.endDate]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const visibleEvents = useMemo(() => {
    if (activeFilter === "all") return events;
    return events.filter((event) => getEventFilter(event) === activeFilter);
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
        .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || "")),
    [visibleEvents, selectedDate]
  );

  function changeMonth(amount: number) {
    setCurrentMonth(
      (previous) =>
        new Date(previous.getFullYear(), previous.getMonth() + amount, 1)
    );
  }

  function goToToday() {
    const today = new Date();
    setCurrentMonth(today);
    setSelectedDate(dateKey(today));
  }

  function openCreateForm() {
    setEditingEvent(null);
    setForm({ ...emptyForm, date: selectedDate });
    setFormError("");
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
    setFormError("");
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
      setFormError("Please provide an event title and date.");
      return;
    }
    if (!form.allDay && (!form.startTime || !form.endTime)) {
      setFormError("Please provide both start and end times.");
      return;
    }
    if (!form.allDay && form.startTime >= form.endTime) {
      setFormError("End time must be later than start time.");
      return;
    }

    setSaving(true);
    setFormError("");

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
        notify.success("Event updated successfully.");
      } else {
        await apiRequest("/calendar-events", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify.success("Event created successfully.");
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
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not save event.";
      setFormError(message);
      notify.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEvent() {
    if (!selectedEvent || selectedEvent.source !== "calendar") return;

    setDeleting(true);
    try {
      const id = selectedEvent._id || selectedEvent.id;
      await apiRequest(`/calendar-events/${id}`, { method: "DELETE" });
      notify.success("Event deleted successfully.");
      setDeleteOpen(false);
      setDetailsOpen(false);
      setSelectedEvent(null);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Could not delete event."
      );
    } finally {
      setDeleting(false);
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
          <p className="text-sm text-primary">Plan your days</p>
          <h1 className="mt-1 text-3xl font-bold text-base-content">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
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

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {filters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => setActiveFilter(filter.value)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              activeFilter === filter.value
                ? "bg-violet-600 text-white"
                : "border border-base-300 bg-base-100 text-base-content/60 hover:border-violet-500/40 hover:text-base-content"
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Calendar + Agenda */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.9fr)]">
        <section className="rounded-2xl border border-base-300 bg-base-100 p-4 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-base-content">
                {monthLabel}
              </h2>
              <p className="mt-1 text-xs text-base-content/50">
                Select a day to see its agenda.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={goToToday}
                className="rounded-lg border border-base-300 px-3 py-2 text-xs text-base-content/70 transition hover:bg-base-200"
              >
                Today
              </button>
              <button
                onClick={() => changeMonth(-1)}
                className="rounded-lg border border-base-300 p-2 text-base-content/70 transition hover:bg-base-200"
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => changeMonth(1)}
                className="rounded-lg border border-base-300 p-2 text-base-content/70 transition hover:bg-base-200"
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingState message="Loading calendar..." />
          ) : loadError ? (
            <ErrorState
              title="Couldn't load calendar"
              description={loadError}
              onRetry={() => void loadEvents()}
            />
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1">
                {weekdays.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-xs font-medium text-base-content/50"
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
                          : "border-transparent hover:border-base-300 hover:bg-base-200"
                      } ${!isCurrentMonth ? "opacity-30" : ""}`}
                    >
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                          isToday
                            ? "bg-violet-600 font-bold text-white"
                            : isSelected
                              ? "text-violet-500"
                              : "text-base-content/70"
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
                          <span className="text-[9px] text-base-content/50">
                            +{dayEvents.length - 4}
                          </span>
                        )}
                      </div>
                      {dayEvents.length > 0 && (
                        <span className="mt-1 hidden text-[10px] text-base-content/50 sm:block">
                          {dayEvents.length} event
                          {dayEvents.length !== 1 ? "s" : ""}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap gap-4 border-t border-base-300 pt-4">
                {[
                  ["bg-emerald-400", "Study"],
                  ["bg-blue-400", "Work"],
                  ["bg-amber-400", "Tasks"],
                  ["bg-violet-400", "Personal"],
                ].map(([color, label]) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 text-xs text-base-content/60"
                  >
                    <span className={`h-2 w-2 rounded-full ${color}`} />
                    {label}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Agenda */}
        <section className="rounded-2xl border border-base-300 bg-base-100 p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-primary">
                Daily agenda
              </p>
              <h2 className="mt-2 text-lg font-semibold text-base-content">
                {formatDate(selectedDate)}
              </h2>
            </div>
            <button
              onClick={openCreateForm}
              className="rounded-lg border border-base-300 p-2 text-base-content/70 transition hover:border-violet-500/40 hover:text-primary"
              aria-label="Add event"
            >
              <Plus size={18} />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12 text-base-content/50">
              <Loader2 className="animate-spin" size={22} />
            </div>
          ) : loadError ? (
            <p className="py-8 text-center text-sm text-base-content/50">
              Calendar events are unavailable.
            </p>
          ) : selectedDayEvents.length === 0 ? (
            <EmptyState
              title="Nothing scheduled"
              description="There are no events for this day."
              icon={<CalendarDays size={28} />}
              action={
                <button
                  onClick={openCreateForm}
                  className="text-sm text-violet-500 hover:text-violet-400"
                >
                  Add an event
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {selectedDayEvents.map((event, index) => (
                <button
                  key={`${event.source}-${event.date}-${event.id}-${index}`}
                  onClick={() => openEventDetails(event)}
                  className="flex w-full gap-3 rounded-xl border border-base-300 bg-base-200 p-3 text-left transition hover:border-violet-500/30 hover:bg-base-300"
                >
                  <div
                    className={`mt-1 w-1 shrink-0 self-stretch rounded-full ${getEventColor(event)}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-medium text-base-content">
                        {event.title}
                      </p>
                      <ChevronRight
                        size={16}
                        className="shrink-0 text-base-content/40"
                      />
                    </div>
                    <p className="mt-1 text-xs capitalize text-base-content/50">
                      {getSourceLabel(event)}
                    </p>
                    <p className="mt-2 text-xs text-base-content/60">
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

      {/* Create / Edit event dialog */}
      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          if (!saving) {
            setFormOpen(open);
            if (!open) setFormError("");
          }
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-lg overflow-y-auto border-base-300 bg-base-100 text-base-content"
          onEscapeKeyDown={(event) => {
            if (saving) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (saving) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {editingEvent ? "Edit event" : "Create event"}
            </DialogTitle>
            <DialogDescription>
              Add something to your calendar.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEvent} className="space-y-4">
            <FormField label="Event title" htmlFor="event-title" required>
              <input
                id="event-title"
                required
                maxLength={100}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Team meeting"
                className={inputClass}
              />
            </FormField>

            <FormField label="Description" htmlFor="event-description">
              <textarea
                id="event-description"
                rows={3}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Add some details..."
                className={`${inputClass} resize-none`}
              />
            </FormField>

            <FormField label="Date" htmlFor="event-date" required>
              <input
                id="event-date"
                required
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={inputClass}
              />
            </FormField>

            <label className="flex cursor-pointer items-center gap-3 text-sm text-base-content/80">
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
                <FormField label="Start time" htmlFor="event-start-time" required>
                  <input
                    id="event-start-time"
                    required
                    type="time"
                    value={form.startTime}
                    onChange={(e) =>
                      setForm({ ...form, startTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </FormField>
                <FormField label="End time" htmlFor="event-end-time" required>
                  <input
                    id="event-end-time"
                    required
                    type="time"
                    value={form.endTime}
                    onChange={(e) =>
                      setForm({ ...form, endTime: e.target.value })
                    }
                    className={inputClass}
                  />
                </FormField>
              </div>
            )}

            <FormField label="Category" htmlFor="event-category">
              <select
                id="event-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputClass}
              >
                <option value="personal">Personal</option>
                <option value="meeting">Meeting</option>
                <option value="appointment">Appointment</option>
                <option value="birthday">Birthday</option>
                <option value="other">Other</option>
              </select>
            </FormField>

            <FormField label="Color" htmlFor="event-color">
              <select
                id="event-color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className={inputClass}
              >
                <option value="violet">Violet</option>
                <option value="blue">Blue</option>
                <option value="green">Green</option>
                <option value="amber">Amber</option>
                <option value="red">Red</option>
              </select>
            </FormField>

            {formError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-500"
              >
                {formError}
              </p>
            )}

            <DialogFooter className="mt-6">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={saving}
                className="rounded-xl border border-base-300 px-4 py-2.5 text-sm text-base-content/70 transition hover:bg-base-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <SubmitButton
                isLoading={saving}
                loadingText="Saving..."
                className="py-2.5"
              >
                {editingEvent ? "Save changes" : "Create event"}
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Event details dialog */}
      <Dialog
        open={detailsOpen}
        onOpenChange={(open) => {
          if (!deleting) setDetailsOpen(open);
        }}
      >
        <DialogContent className="max-w-md border-base-300 bg-base-100 text-base-content">
          {selectedEvent && (
            <>
              <DialogHeader>
                <div className="flex items-start gap-3 pr-8">
                  <span
                    className={`mt-1 h-3 w-3 shrink-0 rounded-full ${getEventColor(selectedEvent)}`}
                  />
                  <div>
                    <DialogTitle>{selectedEvent.title}</DialogTitle>
                    <DialogDescription className="mt-1 capitalize">
                      {getSourceLabel(selectedEvent)}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-4">
                <div className="flex items-center gap-3 text-sm text-base-content/80">
                  <CalendarDays size={17} className="text-violet-400" />
                  {formatDate(selectedEvent.date)}
                </div>
                <div className="flex items-center gap-3 text-sm text-base-content/80">
                  <Clock size={17} className="text-violet-400" />
                  {selectedEvent.allDay ||
                  (!selectedEvent.startTime && !selectedEvent.endTime)
                    ? "All day"
                    : `${selectedEvent.startTime} – ${selectedEvent.endTime}`}
                </div>

                {selectedEvent.description && (
                  <div className="rounded-xl bg-base-200 p-4">
                    <p className="mb-2 text-xs font-medium uppercase tracking-wider text-base-content/50">
                      Description
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-base-content/80">
                      {selectedEvent.description}
                    </p>
                  </div>
                )}

                {selectedEvent.status && (
                  <p className="text-sm text-base-content/60">
                    Status:{" "}
                    <span className="capitalize text-base-content">
                      {selectedEvent.status}
                    </span>
                  </p>
                )}
              </div>

              <DialogFooter className="mt-7 flex-wrap">
                {selectedEvent.source === "calendar" ? (
                  <>
                    <button
                      onClick={() => setDeleteOpen(true)}
                      className="mr-auto flex items-center gap-2 rounded-xl border border-rose-500/20 px-4 py-2.5 text-sm text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>
                    <button
                      onClick={() => openEditForm(selectedEvent)}
                      className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
                    >
                      <Pencil size={16} />
                      Edit event
                    </button>
                  </>
                ) : (
                  <p className="mr-auto text-xs text-base-content/50">
                    Manage this item from its original section.
                  </p>
                )}
                <button
                  onClick={() => setDetailsOpen(false)}
                  className="rounded-xl border border-base-300 px-4 py-2.5 text-sm text-base-content/70 transition hover:bg-base-200"
                >
                  Close
                </button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!deleting) setDeleteOpen(open);
        }}
        title="Delete this event?"
        description={
          selectedEvent
            ? `"${selectedEvent.title}" will be permanently deleted from your calendar.`
            : "This event will be permanently deleted from your calendar."
        }
        confirmText="Delete event"
        isLoading={deleting}
        onConfirm={handleDeleteEvent}
        variant="danger"
      />
    </div>
  );
}
