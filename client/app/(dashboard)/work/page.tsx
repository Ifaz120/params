
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness, CalendarDays, Clock3, Coins, Plus, Pencil, Trash2,
  CheckCircle2, CircleDollarSign, Search, RefreshCw, CalendarCheck, Undo2,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import LoadingState from "@/components/ui/loading-state";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import FormField from "@/components/ui/form-field";
import SubmitButton from "@/components/ui/submit-button";

type WorkShift = {
  _id: string;
  title: string;
  date: string;
  durationHours: number;
  hourlyRate: number;
  notes: string;
  status: "scheduled" | "completed";
  transactionId: string | null;
  completedAt: string | null;
};

type ShiftForm = {
  title: string;
  date: string;
  durationHours: string;
  hourlyRate: string;
  notes: string;
};

type FilterType = "all" | "scheduled" | "completed";
type ConfirmAction = "complete" | "reopen" | "delete";

const getToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const createInitialForm = (): ShiftForm => ({
  title: "",
  date: getToday(),
  durationHours: "",
  hourlyRate: "",
  notes: "",
});

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(amount);

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function WorkPage() {
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [form, setForm] = useState<ShiftForm>(createInitialForm);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>("delete");
  const [selectedShift, setSelectedShift] = useState<WorkShift | null>(null);

  const fetchShifts = useCallback(async () => {
    try {
      setLoadError("");

      const response = await apiRequest<{
        success: boolean;
        count: number;
        data: WorkShift[];
      }>("/work-shifts");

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

    return {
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
      const matchesFilter =
        filter === "all" || shift.status === filter;

      const matchesSearch =
        shift.title.toLowerCase().includes(query) ||
        (shift.notes || "").toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [shifts, filter, search]);

  const openCreateModal = () => {
    setEditingShift(null);
    setForm(createInitialForm());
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

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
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

        notify.success("Work shift updated successfully.");
      } else {
        await apiRequest("/work-shifts", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        notify.success("Work shift created successfully.");
      }

      setModalOpen(false);
      setEditingShift(null);
      setForm(createInitialForm());

      await fetchShifts();
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : "Unable to save this work shift."
      );
    } finally {
      setSaving(false);
    }
  };

  const openConfirmation = (
    shift: WorkShift,
    action: ConfirmAction
  ) => {
    setSelectedShift(shift);
    setConfirmAction(action);
    setConfirmOpen(true);
  };

  const handleConfirmedAction = async () => {
    if (!selectedShift) return;

    const shift = selectedShift;

    try {
      setActionLoading(true);

      if (confirmAction === "complete") {
        await apiRequest(`/work-shifts/${shift._id}/complete`, {
          method: "PATCH",
        });

        notify.success(
          `Shift completed! ${formatCurrency(
            shift.durationHours * shift.hourlyRate
          )} added to your income.`
        );
      } else if (confirmAction === "reopen") {
        await apiRequest(`/work-shifts/${shift._id}/reopen`, {
          method: "PATCH",
        });

        notify.success(
          "Shift reopened. Its earnings were removed from your balance."
        );
      } else {
        await apiRequest(`/work-shifts/${shift._id}`, {
          method: "DELETE",
        });

        notify.success(
          shift.status === "completed"
            ? "Work shift deleted and its earnings removed from your balance."
            : "Work shift deleted successfully."
        );
      }

      setConfirmOpen(false);
      setSelectedShift(null);

      await fetchShifts();
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : confirmAction === "complete"
            ? "Failed to complete shift."
            : confirmAction === "reopen"
              ? "Failed to reopen shift."
              : "Failed to delete shift."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const closeConfirmation = (open: boolean) => {
    if (actionLoading) return;

    setConfirmOpen(open);

    if (!open) {
      setSelectedShift(null);
    }
  };

  const expectedEarnings =
    Number(form.durationHours) > 0 && Number(form.hourlyRate) > 0
      ? Number(form.durationHours) * Number(form.hourlyRate)
      : 0;

  const inputClass =
    "w-full rounded-xl border border-base-300 bg-base-200 px-4 py-3 text-sm text-base-content outline-none transition placeholder:text-base-content/40 focus:border-violet-500";

  const panelClass =
    "rounded-2xl border border-base-300 bg-base-100";

  return (
    <div className="min-h-screen bg-base-200 px-4 py-6 text-base-content sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-violet-500">
              <BriefcaseBusiness size={16} />
              <span>Work management</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight">
              Your Work
            </h1>

            <p className="mt-2 text-sm text-base-content/60">
              Manage your shifts, track your hours, and monitor your earnings.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => void fetchShifts()}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/70 transition hover:bg-base-300 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-violet-500"
            >
              <Plus size={18} />
              Add Shift
            </button>
          </div>
        </div>

        {/* Error */}
        {loadError && !loading && (
          <ErrorState
            title="Couldn't load your shifts"
            description={loadError}
            onRetry={() => void fetchShifts()}
          />
        )}

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className={`${panelClass} p-5`}>
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
                <Coins size={21} />
              </div>
              <span className="text-xs text-base-content/50">
                Completed shifts
              </span>
            </div>

            <p className="mt-5 text-sm text-base-content/60">
              Total earnings
            </p>
            <h2 className="mt-1 text-2xl font-semibold">
              {formatCurrency(stats.totalEarnings)}
            </h2>
          </div>

          <div className={`${panelClass} p-5`}>
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-500">
                <CalendarDays size={21} />
              </div>
              <span className="text-xs text-base-content/50">
                Upcoming work
              </span>
            </div>

            <p className="mt-5 text-sm text-base-content/60">
              Scheduled shifts
            </p>
            <h2 className="mt-1 text-2xl font-semibold">
              {stats.scheduledCount}
            </h2>
          </div>

          <div className={`${panelClass} p-5`}>
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-500">
                <CalendarCheck size={21} />
              </div>
              <span className="text-xs text-base-content/50">
                Finished work
              </span>
            </div>

            <p className="mt-5 text-sm text-base-content/60">
              Completed shifts
            </p>
            <h2 className="mt-1 text-2xl font-semibold">
              {stats.completedCount}
            </h2>
          </div>

          <div className={`${panelClass} p-5`}>
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-amber-500/10 p-3 text-amber-500">
                <Clock3 size={21} />
              </div>
              <span className="text-xs text-base-content/50">
                Scheduled earnings
              </span>
            </div>

            <p className="mt-5 text-sm text-base-content/60">
              Expected earnings
            </p>
            <h2 className="mt-1 text-2xl font-semibold">
              {formatCurrency(stats.expectedEarnings)}
            </h2>
          </div>
        </div>

        {/* Total hours */}
        <div className="flex items-center gap-3 rounded-2xl border border-violet-500/20 bg-violet-500/[0.07] p-5">
          <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
            <Clock3 size={22} />
          </div>

          <div>
            <p className="text-sm text-base-content/60">
              Total completed working hours
            </p>
            <p className="text-xl font-semibold">
              {stats.totalHours.toLocaleString("en-BD")} hours
            </p>
          </div>
        </div>

        {/* Shift list */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold">Your shifts</h2>
              <p className="mt-1 text-sm text-base-content/50">
                View and manage your work schedule.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
              />

              <input
                type="text"
                placeholder="Search shifts..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className={`${inputClass} py-3 pl-10`}
              />
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {([
              { value: "all", label: "All shifts" },
              { value: "scheduled", label: "Scheduled" },
              { value: "completed", label: "Completed" },
            ] as const).map((item) => (
              <button
                type="button"
                key={item.value}
                onClick={() => setFilter(item.value)}
                className={`rounded-lg px-4 py-2 text-sm transition ${
                  filter === item.value
                    ? "bg-violet-600 text-white"
                    : "border border-base-300 bg-base-100 text-base-content/60 hover:bg-base-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Shift content */}
          {loading ? (
            <LoadingState message="Loading your shifts..." />
          ) : loadError ? (
            <div className={`${panelClass} p-6 text-center text-sm text-base-content/50`}>
              Your shift list is unavailable. Use the retry button above.
            </div>
          ) : filteredShifts.length === 0 ? (
            <EmptyState
              icon={<BriefcaseBusiness size={28} />}
              title={
                shifts.length === 0
                  ? "No shifts yet"
                  : "No matching shifts"
              }
              description={
                shifts.length === 0
                  ? "Start tracking your work by adding your first shift."
                  : "Try changing your filters or search query."
              }
              action={
                shifts.length === 0 ? (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-500"
                  >
                    <Plus size={17} />
                    Add your first shift
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredShifts.map((shift) => {
                const earnings =
                  shift.durationHours * shift.hourlyRate;
                const isCompleted = shift.status === "completed";

                return (
                  <article
                    key={shift._id}
                    className={`${panelClass} p-5 transition hover:border-violet-500/30`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="rounded-xl bg-violet-500/10 p-3 text-violet-500">
                          <BriefcaseBusiness size={21} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-semibold">
                            {shift.title}
                          </h3>
                          <p className="mt-1 text-sm text-base-content/50">
                            {formatDate(shift.date)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                          isCompleted
                            ? "bg-emerald-500/10 text-emerald-500"
                            : "bg-amber-500/10 text-amber-500"
                        }`}
                      >
                        {isCompleted ? "Completed" : "Scheduled"}
                      </span>
                    </div>

                    <div className="my-5 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-base-200 p-3">
                        <div className="flex items-center gap-2 text-xs text-base-content/50">
                          <Clock3 size={14} />
                          Duration
                        </div>
                        <p className="mt-2 font-semibold">
                          {shift.durationHours} hours
                        </p>
                      </div>

                      <div className="rounded-xl bg-base-200 p-3">
                        <div className="flex items-center gap-2 text-xs text-base-content/50">
                          <CircleDollarSign size={14} />
                          Hourly rate
                        </div>
                        <p className="mt-2 font-semibold">
                          {formatCurrency(shift.hourlyRate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-base-300 pt-4">
                      <div>
                        <p className="text-xs text-base-content/50">
                          {isCompleted ? "Earned" : "Expected earnings"}
                        </p>
                        <p className="mt-1 text-xl font-semibold text-emerald-500">
                          {formatCurrency(earnings)}
                        </p>
                      </div>

                      {isCompleted ? (
                        <div className="flex items-center gap-2">
                          <div className="mr-1 flex items-center gap-2 text-xs text-emerald-500">
                            <CheckCircle2 size={17} />
                            Added to balance
                          </div>

                          <button
                            type="button"
                            onClick={() => openConfirmation(shift, "reopen")}
                            title="Reopen shift"
                            aria-label={`Reopen ${shift.title}`}
                            className="rounded-lg border border-base-300 p-2.5 text-base-content/60 transition hover:bg-base-300 hover:text-base-content"
                          >
                            <Undo2 size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openConfirmation(shift, "delete")}
                            title="Delete shift"
                            aria-label={`Delete ${shift.title}`}
                            className="rounded-lg border border-base-300 p-2.5 text-base-content/60 transition hover:bg-red-500/10 hover:text-red-500"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(shift)}
                            title="Edit shift"
                            aria-label={`Edit ${shift.title}`}
                            className="rounded-lg border border-base-300 p-2.5 text-base-content/60 transition hover:bg-base-300 hover:text-base-content"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openConfirmation(shift, "delete")}
                            title="Delete shift"
                            aria-label={`Delete ${shift.title}`}
                            className="rounded-lg border border-base-300 p-2.5 text-base-content/60 transition hover:bg-red-500/10 hover:text-red-500"
                          >
                            <Trash2 size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openConfirmation(shift, "complete")}
                            className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-violet-500"
                          >
                            <CheckCircle2 size={15} />
                            Complete
                          </button>
                        </div>
                      )}
                    </div>

                    {shift.notes && (
                      <div className="mt-4 border-t border-base-300 pt-3">
                        <p className="text-xs text-base-content/50">
                          Notes
                        </p>
                        <p className="mt-1 text-sm text-base-content/70">
                          {shift.notes}
                        </p>
                      </div>
                    )}

                    {isCompleted && shift.completedAt && (
                      <p className="mt-3 text-xs text-base-content/40">
                        Completed on {formatDate(shift.completedAt)}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit Shift Dialog */}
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
          className="max-h-[90vh] max-w-lg overflow-y-auto border-base-300 bg-base-100 p-0 text-base-content"
          onEscapeKeyDown={(event) => {
            if (saving) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (saving) event.preventDefault();
          }}
          showCloseButton={!saving}
        >
          <DialogHeader className="border-b border-base-300 p-6">
            <DialogTitle className="text-xl">
              {editingShift ? "Edit shift" : "Add a work shift"}
            </DialogTitle>

            <DialogDescription className="text-sm text-base-content/50">
              Enter your work details below.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <FormField label="Shift title" htmlFor="shift-title" required>
              <input
                id="shift-title"
                type="text"
                required
                placeholder="e.g. Part-time Developer"
                value={form.title}
                onChange={(event) =>
                  handleFormChange("title", event.target.value)
                }
                className={inputClass}
              />
            </FormField>

            <FormField label="Work date" htmlFor="shift-date" required>
              <input
                id="shift-date"
                type="date"
                required
                value={form.date}
                onChange={(event) =>
                  handleFormChange("date", event.target.value)
                }
                className={inputClass}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                label="Duration (hours)"
                htmlFor="shift-duration"
                required
              >
                <input
                  id="shift-duration"
                  type="number"
                  required
                  min="0.1"
                  step="0.1"
                  placeholder="6"
                  value={form.durationHours}
                  onChange={(event) =>
                    handleFormChange("durationHours", event.target.value)
                  }
                  className={inputClass}
                />
              </FormField>

              <FormField
                label="Hourly rate (৳)"
                htmlFor="shift-rate"
                required
              >
                <input
                  id="shift-rate"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  placeholder="250"
                  value={form.hourlyRate}
                  onChange={(event) =>
                    handleFormChange("hourlyRate", event.target.value)
                  }
                  className={inputClass}
                />
              </FormField>
            </div>

            <FormField
              label="Notes"
              htmlFor="shift-notes"
              hint="Optional"
            >
              <textarea
                id="shift-notes"
                rows={3}
                placeholder="Any additional details..."
                value={form.notes}
                onChange={(event) =>
                  handleFormChange("notes", event.target.value)
                }
                className={`${inputClass} resize-none`}
              />
            </FormField>

            {expectedEarnings > 0 && (
              <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.07] p-4">
                <p className="text-xs text-base-content/60">
                  Expected earnings
                </p>
                <p className="mt-1 text-xl font-semibold text-violet-500">
                  {formatCurrency(expectedEarnings)}
                </p>
              </div>
            )}

            <DialogFooter className="border-t border-base-300 pt-5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="rounded-xl border border-base-300 px-4 py-2.5 text-sm font-medium text-base-content/70 transition hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <SubmitButton
                isLoading={saving}
                loadingText="Saving..."
                className="flex-1"
              >
                <Plus size={17} />
                {editingShift ? "Save changes" : "Create shift"}
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Complete / Delete Confirmation */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={closeConfirmation}
        title={
          confirmAction === "complete"
            ? "Complete this shift?"
            : confirmAction === "reopen"
              ? "Reopen this shift?"
              : "Delete this shift?"
        }
        description={
          !selectedShift
            ? "Are you sure you want to continue?"
            : confirmAction === "complete"
              ? `Complete "${selectedShift.title}"? ${formatCurrency(
                  selectedShift.durationHours * selectedShift.hourlyRate
                )} will be added to your income.`
              : confirmAction === "reopen"
                ? `Reopen "${selectedShift.title}"? ${formatCurrency(
                    selectedShift.durationHours * selectedShift.hourlyRate
                  )} will be removed from your income and the shift will be scheduled again.`
                : selectedShift.status === "completed"
                  ? `Delete "${selectedShift.title}"? Its ${formatCurrency(
                      selectedShift.durationHours * selectedShift.hourlyRate
                    )} earnings will also be removed from your balance. This action cannot be undone.`
                  : `Are you sure you want to delete "${selectedShift.title}"? This action cannot be undone.`
        }
        confirmText={
          confirmAction === "complete"
            ? "Complete Shift"
            : confirmAction === "reopen"
              ? "Reopen Shift"
              : "Delete Shift"
        }
        cancelText="Cancel"
        onConfirm={handleConfirmedAction}
        isLoading={actionLoading}
        variant={confirmAction === "complete" ? "default" : "danger"}
      />
    </div>
  );
}
