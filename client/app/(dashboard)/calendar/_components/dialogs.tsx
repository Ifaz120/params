"use client";

import Link from "next/link";
import { Check, CalendarDays, Clock, Pencil, Trash2 } from "lucide-react";
import { useFormatters } from "@/hooks/useFormatters";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { skipKeyboardFocusOnTouch } from "@/components/ui/dialog-focus";
import { inputClasses } from "@/components/ui/field-styles";
import FormField from "@/components/ui/form-field";
import SubmitButton from "@/components/ui/submit-button";
import {
  type CalendarEvent,
  type EventForm,
  categoryChoices,
  colorChoices,
  formatTimeRange,
  getEventColor,
  getSourceHref,
  getSourceLabel,
} from "../_lib";

const secondaryButton =
  "press min-h-12 rounded-xl border border-base-300 px-5 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50";

// --- Add / edit ------------------------------------------------------------

type EventFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: boolean;
  form: EventForm;
  onChange: (form: EventForm) => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  error: string;
};

export function EventFormDialog({
  open,
  onOpenChange,
  editing,
  form,
  onChange,
  onSubmit,
  saving,
  error,
}: EventFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg"
        showCloseButton={!saving}
        onOpenAutoFocus={skipKeyboardFocusOnTouch}
        onEscapeKeyDown={(event) => {
          if (saving) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (saving) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">
            {editing ? "Edit event" : "Add event"}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? "Change the details of this event."
              : "Add something to your calendar."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-5">
          <FormField label="Title" htmlFor="event-title" required>
            <input
              id="event-title"
              type="text"
              required
              maxLength={100}
              value={form.title}
              onChange={(e) => onChange({ ...form, title: e.target.value })}
              placeholder="e.g. Dentist appointment"
              className={inputClasses}
            />
          </FormField>

          <FormField label="Date" htmlFor="event-date" required>
            <input
              id="event-date"
              type="date"
              required
              value={form.date}
              onChange={(e) => onChange({ ...form, date: e.target.value })}
              className={inputClasses}
            />
          </FormField>

          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-base-content/80">
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={(e) =>
                onChange({
                  ...form,
                  allDay: e.target.checked,
                  startTime: "",
                  endTime: "",
                })
              }
              className="checkbox checkbox-primary"
            />
            All-day event
          </label>

          {!form.allDay && (
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Starts" htmlFor="event-start-time" required>
                <input
                  id="event-start-time"
                  type="time"
                  required
                  value={form.startTime}
                  onChange={(e) =>
                    onChange({ ...form, startTime: e.target.value })
                  }
                  className={`${inputClasses} min-w-0 tabular-nums`}
                />
              </FormField>
              <FormField label="Ends" htmlFor="event-end-time" required>
                <input
                  id="event-end-time"
                  type="time"
                  required
                  value={form.endTime}
                  onChange={(e) =>
                    onChange({ ...form, endTime: e.target.value })
                  }
                  className={`${inputClasses} min-w-0 tabular-nums`}
                />
              </FormField>
            </div>
          )}

          <FormField label="Category" htmlFor="event-category">
            <select
              id="event-category"
              value={form.category}
              onChange={(e) => onChange({ ...form, category: e.target.value })}
              className={inputClasses}
            >
              {categoryChoices.map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </select>
          </FormField>

          <div className="flex flex-col gap-2">
            <span
              id="event-color-label"
              className="text-sm font-medium text-base-content/80"
            >
              Colour
            </span>
            <div
              role="radiogroup"
              aria-labelledby="event-color-label"
              className="flex flex-wrap gap-1"
            >
              {colorChoices.map((choice) => {
                const selected = form.color === choice.value;
                return (
                  <button
                    key={choice.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={choice.label}
                    onClick={() => onChange({ ...form, color: choice.value })}
                    className="press flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-white ${choice.dot} ${
                        selected
                          ? "ring-2 ring-base-content ring-offset-2 ring-offset-base-100"
                          : ""
                      }`}
                    >
                      {selected && <Check size={16} aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <FormField label="Description" htmlFor="event-description" hint="Optional">
            <textarea
              id="event-description"
              rows={3}
              maxLength={1000}
              value={form.description}
              onChange={(e) =>
                onChange({ ...form, description: e.target.value })
              }
              placeholder="Add some details"
              className={`${inputClasses} resize-none`}
            />
          </FormField>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
            >
              {error}
            </p>
          )}

          <DialogFooter className="mt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className={secondaryButton}
            >
              Cancel
            </button>
            <SubmitButton
              isLoading={saving}
              loadingText="Saving…"
              className="min-h-12 flex-1"
            >
              {editing ? "Save changes" : "Save event"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Details ---------------------------------------------------------------

type EventDetailsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: CalendarEvent | null;
  onEdit: (event: CalendarEvent) => void;
  onDelete: () => void;
};

export function EventDetailsDialog({
  open,
  onOpenChange,
  event,
  onEdit,
  onDelete,
}: EventDetailsDialogProps) {
  const { formatLongDate } = useFormatters();
  const source = event ? getSourceHref(event) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" onOpenAutoFocus={skipKeyboardFocusOnTouch}>
        {event && (
          <>
            <DialogHeader>
              <div className="flex items-start gap-3 pr-8">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${getEventColor(event)}`}
                />
                <div className="min-w-0">
                  <DialogTitle className="text-xl [overflow-wrap:anywhere]">
                    {event.title}
                  </DialogTitle>
                  <DialogDescription className="mt-1 capitalize">
                    {getSourceLabel(event)}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-3">
              <p className="flex items-center gap-3 text-sm">
                <CalendarDays
                  size={17}
                  aria-hidden="true"
                  className="shrink-0 text-primary"
                />
                {formatLongDate(event.date)}
              </p>
              <p className="flex items-center gap-3 text-sm tabular-nums">
                <Clock
                  size={17}
                  aria-hidden="true"
                  className="shrink-0 text-primary"
                />
                {formatTimeRange(event)}
              </p>

              {event.courseName && (
                <p className="text-sm text-base-content/70">
                  Course: {event.courseName}
                </p>
              )}

              {event.description && (
                <div className="rounded-xl bg-base-200 p-4">
                  <p className="mb-1.5 text-xs font-medium text-base-content/70">
                    Description
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
                    {event.description}
                  </p>
                </div>
              )}

              {event.status && (
                <p className="text-sm text-base-content/70">
                  Status:{" "}
                  <span className="capitalize text-base-content">
                    {event.status}
                  </span>
                </p>
              )}
            </div>

            <DialogFooter className="mt-6 flex-wrap">
              {event.source === "calendar" ? (
                <>
                  <button
                    type="button"
                    onClick={onDelete}
                    className="press mr-auto flex min-h-12 items-center gap-2 rounded-xl border border-error/30 px-4 text-sm font-medium text-error transition-colors hover:bg-error/10"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(event)}
                    className="press flex min-h-12 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
                  >
                    <Pencil size={16} aria-hidden="true" />
                    Edit
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    className={secondaryButton}
                  >
                    Close
                  </button>
                  {source && (
                    <Link
                      href={source.href}
                      className="press flex min-h-12 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
                    >
                      {source.label}
                    </Link>
                  )}
                </>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
