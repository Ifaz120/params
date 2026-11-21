"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Undo2,
} from "lucide-react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { useFormatters } from "@/hooks/useFormatters";
import {
  isOwed,
  owedText,
  shiftEarnings,
  type WorkShift,
  type WorkShiftsResponse,
} from "@/lib/work";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import ConfirmDialog from "@/components/ui/confirm-dialog";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import { inputClasses } from "@/components/ui/field-styles";
import FormField from "@/components/ui/form-field";
import PageHeader from "@/components/ui/page-header";
import TourButton from "@/components/tour/TourButton";
import { usePageTour } from "@/hooks/usePageTour";
import SearchInput from "@/components/ui/search-input";
import SegmentedControl from "@/components/ui/segmented-control";
import SubmitButton from "@/components/ui/submit-button";
import PayShiftsDialog from "@/components/work/pay-shifts-dialog";

import CompleteShiftDialog from "./_components/complete-shift-dialog";

type ShiftForm = {
  title: string;
  date: string;
  durationHours: string;
  hourlyRate: string;
  notes: string;
};

type FilterType = "all" | "scheduled" | "completed";
type ConfirmAction = "reopen" | "delete";

const createInitialForm = (today: string): ShiftForm => ({
  title: "",
  date: today,
  durationHours: "",
  hourlyRate: "",
  notes: "",
});

const filterOptions: { value: FilterType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "scheduled", label: "Upcoming" },
  { value: "completed", label: "Completed" },
];

const earnedText = "text-emerald-600 dark:text-emerald-400";
const upcomingText = "text-amber-700 dark:text-amber-400";

const iconButton =
  "press flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-base-300 text-base-content/70 transition-colors disabled:opacity-40";

// useSearchParams needs a Suspense boundary, so the page is wrapped below.
function WorkContent() {
  // Money and dates follow the saved currency, country and timezone.
  const { formatHours, formatMoney, formatWeekdayDate, todayKey, currency } =
    useFormatters();
  // Home's "Add shift" shortcut links here with ?new=1 to open the form.
  const openForm = useSearchParams().get("new") === "1";

  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(openForm);
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [form, setForm] = useState<ShiftForm>(() =>
    createInitialForm(todayKey())
  );

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>("delete");
  const [selectedShift, setSelectedShift] = useState<WorkShift | null>(null);

  // "Have you been paid?" when completing, and "Mark as paid" for owed shifts.
  const [completingShift, setCompletingShift] = useState<WorkShift | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeSaving, setCompleteSaving] = useState<"paid" | "owed" | null>(null);
  const [payingShift, setPayingShift] = useState<WorkShift | null>(null);
  const [payOpen, setPayOpen] = useState(false);

  const fetchShifts = useCallback(async () => {
    try {
      setLoadError("");

      const response = await apiRequest<WorkShiftsResponse>("/work-shifts");

      setShifts(response.data);
      return true;
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to fetch work shifts."
      );
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchShifts();
  }, [fetchShifts]);

  const stats = useMemo(() => {
    const completed = shifts.filter((shift) => shift.status === "completed");
    const scheduled = shifts.filter((shift) => shift.status === "scheduled");
    const owed = completed.filter(isOwed);

    return {
      owedTotal:
        Math.round(owed.reduce((sum, shift) => sum + shiftEarnings(shift), 0) * 100) / 100,
      owedCount: owed.length,
      totalEarnings: completed.reduce(
        (sum, shift) => sum + shift.durationHours * shift.hourlyRate,
        0
      ),
      expectedEarnings: scheduled.reduce(
        (sum, shift) => sum + shift.durationHours * shift.hourlyRate,
        0
      ),
      completedCount: completed.length,
      scheduledCount: scheduled.length,
      totalHours: completed.reduce(
        (sum, shift) => sum + shift.durationHours,
        0
      ),
    };
  }, [shifts]);

  const filteredShifts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return shifts.filter((shift) => {
      const matchesFilter = filter === "all" || shift.status === filter;

      const matchesSearch =
        shift.title.toLowerCase().includes(query) ||
        (shift.notes || "").toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [shifts, filter, search]);

  // Upcoming shifts first, soonest on top; then shifts still waiting for
  // payment, oldest on top (owed longest); then paid ones, latest on top.
  const sections = useMemo(() => {
    const byDate = (a: WorkShift, b: WorkShift) =>
      a.date.localeCompare(b.date);

    const upcoming = filteredShifts
      .filter((shift) => shift.status === "scheduled")
      .sort(byDate);

    const owed = filteredShifts.filter(isOwed).sort(byDate);

    const completed = filteredShifts
      .filter((shift) => shift.status === "completed" && !isOwed(shift))
      .sort((a, b) => byDate(b, a));

    return [
      { key: "scheduled", label: "Upcoming", items: upcoming },
      { key: "owed", label: "Awaiting payment", items: owed },
      { key: "completed", label: "Completed and paid", items: completed },
    ].filter((section) => section.items.length > 0);
  }, [filteredShifts]);

  const hasFilters = filter !== "all" || search.trim() !== "";

  // Product tour: starts by itself on the first visit, once the shifts are in.
  const { start: startTour } = usePageTour("work", !loading && !loadError);

  const openCreateModal = () => {
    setEditingShift(null);
    setForm(createInitialForm(todayKey()));
    setModalOpen(true);
  };

  const openEditModal = (shift: WorkShift) => {
    setEditingShift(shift);

    setForm({
      title: shift.title,
      date: shift.date.slice(0, 10),
      durationHours: String(shift.durationHours),
      hourlyRate: String(shift.hourlyRate),
      notes: shift.notes || "",
    });

    setModalOpen(true);
  };

  const handleFormChange = (field: keyof ShiftForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const durationHours = Number(form.durationHours);
    const hourlyRate = Number(form.hourlyRate);

    if (!Number.isFinite(durationHours) || durationHours <= 0) {
      notify.error("Enter a valid shift duration.");
      return;
    }

    if (!Number.isFinite(hourlyRate) || hourlyRate <= 0) {
      notify.error("Enter a valid hourly rate.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      date: form.date,
      durationHours,
      hourlyRate,
      notes: form.notes.trim(),
    };

    try {
      setSaving(true);

      if (editingShift) {
        await apiRequest(`/work-shifts/${editingShift._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        notify.success("Shift updated.");
      } else {
        await apiRequest("/work-shifts", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        notify.success("Shift added.");
      }

      setModalOpen(false);
      setEditingShift(null);
      setForm(createInitialForm(todayKey()));

      await fetchShifts();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't save this shift."
      );
    } finally {
      setSaving(false);
    }
  };

  const openConfirmation = (shift: WorkShift, action: ConfirmAction) => {
    setSelectedShift(shift);
    setConfirmAction(action);
    setConfirmOpen(true);
  };

  const handleConfirmedAction = async () => {
    if (!selectedShift) return;

    const shift = selectedShift;

    try {
      setActionLoading(true);

      if (confirmAction === "reopen") {
        await apiRequest(`/work-shifts/${shift._id}/reopen`, {
          method: "PATCH",
        });

        notify.success(
          isOwed(shift)
            ? "Shift reopened. It is no longer waiting for payment."
            : "Shift reopened. Its earnings were removed from your balance."
        );
      } else {
        await apiRequest(`/work-shifts/${shift._id}`, {
          method: "DELETE",
        });

        notify.success(
          shift.status === "completed" && !isOwed(shift)
            ? "Shift deleted. Its earnings were removed from your balance."
            : "Shift deleted."
        );
      }

      setConfirmOpen(false);
      setSelectedShift(null);

      await fetchShifts();
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : confirmAction === "reopen"
            ? "Couldn't reopen the shift."
            : "Couldn't delete the shift."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const openCompletion = (shift: WorkShift) => {
    setCompletingShift(shift);
    setCompleteOpen(true);
  };

  // The answer to "Have you been paid?": paid adds the income now, not paid
  // leaves the shift owed (Balance > Owed to you).
  const handleComplete = async (paid: boolean) => {
    if (!completingShift || completeSaving) return;

    const shift = completingShift;

    try {
      setCompleteSaving(paid ? "paid" : "owed");

      await apiRequest(`/work-shifts/${shift._id}/complete`, {
        method: "PATCH",
        body: JSON.stringify({ paid }),
      });

      notify.success(
        paid
          ? `Shift completed. ${formatMoney(shiftEarnings(shift))} added to your balance.`
          : `Shift completed. ${formatMoney(shiftEarnings(shift))} is waiting under Owed to you in Balance.`
      );

      setCompleteOpen(false);
      await fetchShifts();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't complete the shift."
      );
    } finally {
      setCompleteSaving(null);
    }
  };

  const openPayment = (shift: WorkShift) => {
    setPayingShift(shift);
    setPayOpen(true);
  };

  const closeConfirmation = (open: boolean) => {
    if (actionLoading) return;

    setConfirmOpen(open);

    if (!open) {
      setSelectedShift(null);
    }
  };

  const expectedFromForm =
    Number(form.durationHours) > 0 && Number(form.hourlyRate) > 0
      ? Number(form.durationHours) * Number(form.hourlyRate)
      : 0;

  return (
    <div className="space-y-5 text-base-content lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      {/* Left column on desktop: heading, earnings, add button */}
      <div className="space-y-5 lg:sticky lg:top-6">
        <PageHeader
          title="Work"
          actions={
            <>
              <TourButton tour="work" onStart={startTour} />
              <button
                type="button"
                onClick={() => void fetchShifts()}
                disabled={loading}
                aria-label="Refresh shifts"
                className="press flex h-11 w-11 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 transition-colors hover:text-base-content disabled:opacity-50"
              >
                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              </button>
            </>
          }
        />

        {loadError && !loading && (
          <ErrorState
            title="Couldn't load your shifts"
            description={loadError}
            onRetry={() => void fetchShifts()}
          />
        )}

        {/* The one bold element: what you have earned, with hours and what is coming */}
        <section
          aria-label="Earnings summary"
          data-tour="work-summary"
          className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
        >
          <p className="text-sm font-medium text-primary-content/80">
            Total earned
          </p>

          {loading ? (
            <div className="mt-2 h-10 w-48 animate-pulse rounded-lg bg-white/20" />
          ) : (
            <p className="mt-1 text-[clamp(1.75rem,8.5vw,2.5rem)] font-bold leading-tight tracking-tight tabular-nums [overflow-wrap:anywhere]">
              {formatMoney(stats.totalEarnings)}
            </p>
          )}

          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="text-xs font-medium text-primary-content/80">
                Hours worked
              </dt>
              <dd className="mt-1 text-base font-semibold leading-snug tabular-nums [overflow-wrap:anywhere]">
                {loading ? "…" : formatHours(stats.totalHours)}
                <span className="mt-0.5 block text-xs font-normal text-primary-content/90">
                  {loading
                    ? " "
                    : `${stats.completedCount} ${stats.completedCount === 1 ? "shift" : "shifts"}`}
                </span>
              </dd>
            </div>

            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="text-xs font-medium text-primary-content/80">
                Still to come
              </dt>
              <dd className="mt-1 text-base font-semibold leading-snug tabular-nums [overflow-wrap:anywhere]">
                {loading ? "…" : formatMoney(stats.expectedEarnings)}
                <span className="mt-0.5 block text-xs font-normal text-primary-content/90">
                  {loading ? " " : `${stats.scheduledCount} upcoming`}
                </span>
              </dd>
            </div>
          </dl>

          {!loading && stats.owedCount > 0 && (
            <p className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-white/20 pt-3 text-sm text-primary-content/85">
              <span>
                Awaiting payment ({stats.owedCount}{" "}
                {stats.owedCount === 1 ? "shift" : "shifts"})
              </span>
              <span className="font-semibold tabular-nums [overflow-wrap:anywhere]">
                {formatMoney(stats.owedTotal)}
              </span>
            </p>
          )}
        </section>

        <button
          type="button"
          onClick={openCreateModal}
          data-tour="work-add"
          className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
        >
          <Plus size={18} aria-hidden="true" />
          Add shift
        </button>
      </div>

      {/* Shift list */}
      <section
        aria-label="Shifts"
        className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
      >
        <div className="space-y-3 border-b border-base-300 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Shifts</h2>

            {!loading && !loadError && (
              <p className="text-sm text-base-content/60" aria-live="polite">
                {filteredShifts.length}{" "}
                {filteredShifts.length === 1 ? "shift" : "shifts"}
              </p>
            )}
          </div>

          <div data-tour="work-filter" className="space-y-3">
            <SegmentedControl
              label="Filter by status"
              options={filterOptions}
              value={filter}
              onChange={setFilter}
            />

            <SearchInput
              label="Search shifts"
              placeholder="Search title or note"
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>

        {loading ? (
          <ul aria-hidden="true" className="divide-y divide-base-300">
            {[0, 1, 2].map((item) => (
              <li key={item} className="space-y-3 px-4 py-4">
                <div className="flex justify-between gap-3">
                  <div className="h-4 w-1/2 animate-pulse rounded bg-base-200" />
                  <div className="h-4 w-20 animate-pulse rounded bg-base-200" />
                </div>
                <div className="h-3 w-2/3 animate-pulse rounded bg-base-200" />
                <div className="h-11 animate-pulse rounded-xl bg-base-200" />
              </li>
            ))}
          </ul>
        ) : loadError ? (
          <p className="p-6 text-center text-sm text-base-content/60">
            Your shifts will show here once they load.
          </p>
        ) : filteredShifts.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<BriefcaseBusiness size={24} />}
              title={shifts.length === 0 ? "No shifts yet" : "Nothing matches"}
              description={
                shifts.length === 0
                  ? "Add your first shift to start tracking hours and earnings."
                  : "Change the filter or search to see more."
              }
              action={
                shifts.length === 0 ? (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="press flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
                  >
                    <Plus size={17} aria-hidden="true" />
                    Add shift
                  </button>
                ) : hasFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFilter("all");
                      setSearch("");
                    }}
                    className="press min-h-11 rounded-xl border border-base-300 px-4 text-sm font-medium transition-colors hover:bg-base-200"
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div>
            {sections.map((section, sectionIndex) => (
              <div key={section.key}>
                <h3 className="bg-base-200/60 px-4 py-2 text-xs font-semibold text-base-content/60">
                  {section.label}
                </h3>

                <ul className="divide-y divide-base-300">
                  {section.items.map((shift, shiftIndex) => {
                    const earnings = shiftEarnings(shift);
                    const isCompleted = shift.status === "completed";
                    const owed = isOwed(shift);

                    return (
                      <li
                        key={shift._id}
                        data-tour={
                          sectionIndex === 0 && shiftIndex === 0
                            ? "work-shift"
                            : undefined
                        }
                        className="space-y-3 px-4 py-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium [overflow-wrap:anywhere]">
                              {shift.title}
                            </p>
                            <p className="mt-0.5 text-sm text-base-content/60">
                              {formatWeekdayDate(shift.date)}
                            </p>
                            <p className="text-sm text-base-content/60 tabular-nums">
                              {formatHours(shift.durationHours)} ×{" "}
                              {formatMoney(shift.hourlyRate)}/h
                            </p>
                          </div>

                          <p
                            className={`shrink-0 text-right text-base font-semibold tabular-nums break-words ${
                              owed ? owedText : isCompleted ? earnedText : upcomingText
                            }`}
                          >
                            <span className="sr-only">
                              {owed ? "Owed " : isCompleted ? "Earned " : "Expected "}
                            </span>
                            {formatMoney(earnings)}
                          </p>
                        </div>

                        {shift.notes && (
                          <p className="line-clamp-3 text-sm text-base-content/70 [overflow-wrap:anywhere]">
                            {shift.notes}
                          </p>
                        )}

                        {owed ? (
                          <div className="space-y-2">
                            <p
                              className={`flex items-center gap-1.5 text-sm ${owedText}`}
                            >
                              <Clock3
                                size={16}
                                className="shrink-0"
                                aria-hidden="true"
                              />
                              Done, waiting for payment
                            </p>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openPayment(shift)}
                                aria-label={`Mark as paid: ${shift.title}`}
                                className="press flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500/10 px-4 text-sm font-semibold text-amber-800 ring-1 ring-amber-500/30 transition-colors hover:bg-amber-500/15 dark:text-amber-300"
                              >
                                <BadgeCheck size={17} aria-hidden="true" />
                                Mark as paid
                              </button>

                              <button
                                type="button"
                                onClick={() => openConfirmation(shift, "reopen")}
                                aria-label={`Reopen shift: ${shift.title}`}
                                className={`${iconButton} hover:bg-base-200 hover:text-base-content`}
                              >
                                <Undo2 size={17} />
                              </button>

                              <button
                                type="button"
                                onClick={() => openConfirmation(shift, "delete")}
                                aria-label={`Delete ${shift.title}`}
                                className={`${iconButton} hover:bg-rose-500/10 hover:text-rose-500`}
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </div>
                        ) : isCompleted ? (
                          <div className="flex items-center gap-2">
                            <p
                              className={`flex min-w-0 flex-1 items-center gap-1.5 text-sm ${earnedText}`}
                            >
                              <CheckCircle2
                                size={16}
                                className="shrink-0"
                                aria-hidden="true"
                              />
                              Added to balance
                            </p>

                            <button
                              type="button"
                              onClick={() => openConfirmation(shift, "reopen")}
                              aria-label={`Reopen shift: ${shift.title}`}
                              className={`${iconButton} gap-1.5 px-3 text-sm font-medium hover:bg-base-200`}
                            >
                              <Undo2 size={16} aria-hidden="true" />
                              Reopen
                            </button>

                            <button
                              type="button"
                              onClick={() => openConfirmation(shift, "delete")}
                              aria-label={`Delete ${shift.title}`}
                              className={`${iconButton} hover:bg-rose-500/10 hover:text-rose-500`}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openCompletion(shift)}
                              aria-label={`Complete shift: ${shift.title}`}
                              className="press flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
                            >
                              <CheckCircle2 size={17} aria-hidden="true" />
                              Complete shift
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(shift)}
                              aria-label={`Edit ${shift.title}`}
                              className={`${iconButton} hover:bg-base-200 hover:text-base-content`}
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              onClick={() => openConfirmation(shift, "delete")}
                              aria-label={`Delete ${shift.title}`}
                              className={`${iconButton} hover:bg-rose-500/10 hover:text-rose-500`}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / edit shift dialog */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          if (saving) return;

          setModalOpen(open);

          if (!open) {
            setEditingShift(null);
          }
        }}
      >
        <DialogContent
          className="max-w-md"
          onOpenAutoFocus={(event) => {
            // On phones, focusing the title would open the keyboard over the
            // form. Focus the dialog itself; on desktop keep the default.
            if (window.matchMedia("(pointer: coarse)").matches) {
              event.preventDefault();
              (event.currentTarget as HTMLElement).focus();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-xl">
              {editingShift ? "Edit shift" : "Add shift"}
            </DialogTitle>

            <DialogDescription>
              {editingShift
                ? "Change the details of this upcoming shift."
                : "Plan a shift. You can complete it once the work is done."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5">
            <FormField label="Shift title" htmlFor="shift-title" required>
              <input
                id="shift-title"
                type="text"
                required
                maxLength={100}
                placeholder="e.g. Café evening shift"
                value={form.title}
                onChange={(event) =>
                  handleFormChange("title", event.target.value)
                }
                className={inputClasses}
              />
            </FormField>

            <FormField label="Date" htmlFor="shift-date" required>
              <input
                id="shift-date"
                type="date"
                required
                value={form.date}
                onChange={(event) =>
                  handleFormChange("date", event.target.value)
                }
                className={inputClasses}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Hours" htmlFor="shift-duration" required>
                <input
                  id="shift-duration"
                  type="number"
                  inputMode="decimal"
                  required
                  min="0.1"
                  max="24"
                  step="0.01"
                  placeholder="6"
                  value={form.durationHours}
                  onChange={(event) =>
                    handleFormChange("durationHours", event.target.value)
                  }
                  className={`${inputClasses} tabular-nums`}
                />
              </FormField>

              <FormField label={`Rate per hour (${currency})`} htmlFor="shift-rate" required>
                <input
                  id="shift-rate"
                  type="number"
                  inputMode="decimal"
                  required
                  min="0.01"
                  max="1000000"
                  step="0.01"
                  placeholder="250"
                  value={form.hourlyRate}
                  onChange={(event) =>
                    handleFormChange("hourlyRate", event.target.value)
                  }
                  className={`${inputClasses} tabular-nums`}
                />
              </FormField>
            </div>

            <FormField label="Note" htmlFor="shift-notes" hint="Optional">
              <textarea
                id="shift-notes"
                rows={3}
                maxLength={500}
                placeholder="Anything to remember about this shift"
                value={form.notes}
                onChange={(event) =>
                  handleFormChange("notes", event.target.value)
                }
                className={`${inputClasses} resize-none`}
              />
            </FormField>

            {expectedFromForm > 0 && (
              <div className="rounded-xl bg-primary/10 px-4 py-3">
                <p className="text-xs text-base-content/70">
                  You will earn
                </p>
                <p className="mt-0.5 text-xl font-semibold tabular-nums [overflow-wrap:anywhere]">
                  {formatMoney(expectedFromForm)}
                </p>
              </div>
            )}

            <DialogFooter className="mt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="press min-h-12 rounded-xl border border-base-300 px-5 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <SubmitButton
                isLoading={saving}
                loadingText="Saving…"
                className="min-h-12 flex-1"
              >
                {editingShift ? "Save changes" : "Save shift"}
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* "Have you been paid?" when completing a shift */}
      <CompleteShiftDialog
        shift={completingShift}
        open={completeOpen}
        onOpenChange={setCompleteOpen}
        saving={completeSaving}
        onChoose={(paid) => void handleComplete(paid)}
      />

      {/* Payday for one owed shift (Balance can pay several at once) */}
      <PayShiftsDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        shifts={payingShift ? [payingShift] : []}
        onPaid={async () => {
          await fetchShifts();
        }}
      />

      {/* Reopen / delete confirmation */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={closeConfirmation}
        title={
          confirmAction === "reopen" ? "Reopen this shift?" : "Delete this shift?"
        }
        description={
          !selectedShift
            ? "Are you sure you want to continue?"
            : confirmAction === "reopen"
              ? isOwed(selectedShift)
                ? `Reopen "${selectedShift.title}"? It will no longer be waiting for payment and the shift will be upcoming again.`
                : `Reopen "${selectedShift.title}"? ${formatMoney(
                    shiftEarnings(selectedShift)
                  )} will be removed from your income and the shift will be upcoming again.`
              : selectedShift.status === "completed" && !isOwed(selectedShift)
                ? `Delete "${selectedShift.title}"? Its ${formatMoney(
                    shiftEarnings(selectedShift)
                  )} earnings will also be removed from your balance. You can't undo this.`
                : `Delete "${selectedShift.title}"? You can't undo this.`
        }
        confirmText={confirmAction === "reopen" ? "Reopen shift" : "Delete shift"}
        cancelText="Keep it"
        onConfirm={handleConfirmedAction}
        isLoading={actionLoading}
        variant="danger"
      />
    </div>
  );
}

export default function WorkPage() {
  return (
    <Suspense fallback={null}>
      <WorkContent />
    </Suspense>
  );
}
