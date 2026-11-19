"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { useFormatters } from "@/hooks/useFormatters";

import ConfirmDialog from "@/components/ui/confirm-dialog";
import ErrorState from "@/components/ui/error-state";
import PageHeader from "@/components/ui/page-header";
import TourButton from "@/components/tour/TourButton";
import { usePageTour } from "@/hooks/usePageTour";
import SegmentedControl from "@/components/ui/segmented-control";

import Agenda from "./_components/agenda";
import { EventDetailsDialog, EventFormDialog } from "./_components/dialogs";
import MonthGrid from "./_components/month-grid";
import {
  type CalendarEvent,
  type CalendarResponse,
  type EventForm,
  type FilterValue,
  dateKey,
  emptyForm,
  filterOptions,
  getEventFilter,
  getMonthDays,
  getMonthRange,
  groupByDay,
  sortByTime,
} from "./_lib";

const navButton =
  "press flex h-11 w-11 items-center justify-center rounded-xl border border-base-300 text-base-content/70 transition-colors hover:bg-base-200 hover:text-base-content";

// useSearchParams needs a Suspense boundary, so the page is wrapped below.
function CalendarContent() {
  // Home's "Event" shortcut links here with ?new=1 to open the form.
  const openForm = useSearchParams().get("new") === "1";

  // "Today" follows the saved timezone.
  const { now, formatMonth } = useFormatters();

  const [currentMonth, setCurrentMonth] = useState(() => now());
  const [selectedDate, setSelectedDate] = useState(() => dateKey(now()));
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [activeFilter, setActiveFilter] = useState<FilterValue>("all");

  // `loading` is only the very first load; later month changes keep the grid.
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");

  const [formOpen, setFormOpen] = useState(openForm);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [form, setForm] = useState<EventForm>(() => ({
    ...emptyForm,
    date: dateKey(now()),
  }));

  const monthRange = useMemo(() => getMonthRange(currentMonth), [currentMonth]);
  const requestId = useRef(0);

  const loadEvents = useCallback(async () => {
    // Only the latest request may update the page (fast month switching).
    const id = ++requestId.current;
    setRefreshing(true);
    setLoadError("");

    try {
      const response = await apiRequest<CalendarResponse>(
        `/calendar?startDate=${monthRange.startDate}&endDate=${monthRange.endDate}`
      );
      if (id !== requestId.current) return;
      setEvents(response.events || []);
    } catch (err) {
      if (id !== requestId.current) return;
      const message =
        err instanceof Error ? err.message : "Failed to load calendar.";
      setLoadError(message);
      notify.error(message);
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [monthRange.startDate, monthRange.endDate]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents, refreshKey]);

  const visibleEvents = useMemo(() => {
    if (activeFilter === "all") return events;
    return events.filter((event) => getEventFilter(event) === activeFilter);
  }, [events, activeFilter]);

  const eventsByDay = useMemo(() => groupByDay(visibleEvents), [visibleEvents]);

  const monthDays = useMemo(
    () => getMonthDays(monthRange.startDate, monthRange.endDate),
    [monthRange.startDate, monthRange.endDate]
  );

  const selectedDayEvents = useMemo(
    () => (eventsByDay.get(selectedDate) ?? []).slice().sort(sortByTime),
    [eventsByDay, selectedDate]
  );

  const todayKey = dateKey(now());

  function changeMonth(amount: number) {
    const next = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + amount,
      1
    );
    setCurrentMonth(next);

    // Keep a day selected that belongs to the month on screen.
    const today = now();
    const hasToday =
      next.getFullYear() === today.getFullYear() &&
      next.getMonth() === today.getMonth();
    setSelectedDate(dateKey(hasToday ? today : next));
  }

  // Product tour: starts by itself on the first visit, once the month is in.
  const { start: startTour } = usePageTour("calendar", !loading && !loadError);

  function goToToday() {
    const today = now();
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

  function handleFormOpenChange(open: boolean) {
    if (saving) return;
    setFormOpen(open);
    if (!open) {
      setFormError("");
      setEditingEvent(null);
    }
  }

  async function handleSaveEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!form.title.trim() || !form.date) {
      setFormError("Add a title and a date.");
      return;
    }
    if (!form.allDay && (!form.startTime || !form.endTime)) {
      setFormError("Add both a start and an end time.");
      return;
    }
    if (!form.allDay && form.startTime >= form.endTime) {
      setFormError("The end time must be later than the start time.");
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
        notify.success("Event updated.");
      } else {
        await apiRequest("/calendar-events", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify.success("Event added.");
      }

      setFormOpen(false);
      setEditingEvent(null);
      // Jump to the saved day. If it is in the same month, the range does not
      // change, so ask for a reload explicitly.
      setCurrentMonth(
        new Date(
          Number(form.date.slice(0, 4)),
          Number(form.date.slice(5, 7)) - 1,
          1
        )
      );
      setSelectedDate(form.date);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Couldn't save this event."
      );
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
      notify.success("Event deleted.");
      setDeleteOpen(false);
      setDetailsOpen(false);
      setSelectedEvent(null);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't delete this event."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5 text-base-content">
      <PageHeader
        title="Calendar"
        actions={
          <>
            <TourButton tour="calendar" onStart={startTour} />
            <button
              type="button"
              onClick={goToToday}
              className="press flex h-11 items-center rounded-xl border border-base-300 bg-base-100 px-4 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-200"
            >
              Today
            </button>
          </>
        }
      />

      <div data-tour="calendar-filter">
        <SegmentedControl
          label="Show"
          options={filterOptions}
          value={activeFilter}
          onChange={setActiveFilter}
          dense
        />
      </div>

      <div className="space-y-5 xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-6 xl:space-y-0">
        <section
          aria-label="Month view"
          data-tour="calendar-month"
          className="rounded-2xl border border-base-300 bg-base-100 p-3 sm:p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2
              className="min-w-0 text-lg font-semibold sm:text-xl"
              aria-live="polite"
            >
              {formatMonth(currentMonth)}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className={navButton}
                aria-label="Previous month"
              >
                <ChevronLeft size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className={navButton}
                aria-label="Next month"
              >
                <ChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          </div>

          {loading ? (
            <div aria-hidden="true" className="grid grid-cols-7 gap-1">
              {Array.from({ length: 35 }, (_, item) => (
                <div
                  key={item}
                  className="h-[3.25rem] animate-pulse rounded-xl bg-base-200 motion-reduce:animate-none sm:h-24"
                />
              ))}
            </div>
          ) : loadError ? (
            <ErrorState
              title="Couldn't load your calendar"
              description={loadError}
              onRetry={() => void loadEvents()}
            />
          ) : (
            <MonthGrid
              days={monthDays}
              currentMonth={currentMonth}
              selectedDate={selectedDate}
              eventsByDay={eventsByDay}
              onSelect={setSelectedDate}
              refreshing={refreshing}
            />
          )}
        </section>

        <Agenda
          selectedDate={selectedDate}
          isToday={selectedDate === todayKey}
          events={selectedDayEvents}
          loading={loading}
          loadError={Boolean(loadError)}
          filtered={activeFilter !== "all"}
          onAdd={openCreateForm}
          onOpen={openEventDetails}
        />
      </div>

      <EventFormDialog
        open={formOpen}
        onOpenChange={handleFormOpenChange}
        editing={Boolean(editingEvent)}
        form={form}
        onChange={setForm}
        onSubmit={handleSaveEvent}
        saving={saving}
        error={formError}
      />

      <EventDetailsDialog
        open={detailsOpen}
        onOpenChange={(open) => {
          if (!deleting) setDetailsOpen(open);
        }}
        event={selectedEvent}
        onEdit={openEditForm}
        onDelete={() => setDeleteOpen(true)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!deleting) setDeleteOpen(open);
        }}
        title="Delete this event?"
        description={
          selectedEvent
            ? `"${selectedEvent.title}" will be deleted from your calendar. You can't undo this.`
            : "This event will be deleted from your calendar. You can't undo this."
        }
        confirmText="Delete event"
        cancelText="Keep it"
        isLoading={deleting}
        onConfirm={handleDeleteEvent}
        variant="danger"
      />
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={null}>
      <CalendarContent />
    </Suspense>
  );
}
