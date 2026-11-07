
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  Coins,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  CircleDollarSign,
  Search,
  X,
  Loader2,
  RefreshCw,
  CalendarCheck,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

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

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const initialForm: ShiftForm = {
  title: "",
  date: getToday(),
  durationHours: "",
  hourlyRate: "",
  notes: "",
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(amount);
};

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function WorkPage() {
  const [shifts, setShifts] = useState<WorkShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<WorkShift | null>(null);
  const [form, setForm] = useState<ShiftForm>(initialForm);

  // Fetch shifts from the backend
  const fetchShifts = useCallback(async () => {
    try {
      setError("");

      const response = await apiRequest<{
        success: boolean;
        count: number;
        data: WorkShift[];
      }>("/work-shifts");

      setShifts(response.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch work shifts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  // Calculate dashboard statistics
  const stats = useMemo(() => {
    const completed = shifts.filter(
      (shift) => shift.status === "completed"
    );

    const scheduled = shifts.filter(
      (shift) => shift.status === "scheduled"
    );

    const totalEarnings = completed.reduce(
      (total, shift) =>
        total + shift.durationHours * shift.hourlyRate,
      0
    );

    const expectedEarnings = scheduled.reduce(
      (total, shift) =>
        total + shift.durationHours * shift.hourlyRate,
      0
    );

    const totalHours = completed.reduce(
      (total, shift) => total + shift.durationHours,
      0
    );

    return {
      totalEarnings,
      expectedEarnings,
      completedCount: completed.length,
      scheduledCount: scheduled.length,
      totalHours,
    };
  }, [shifts]);

  // Search and filter shifts
  const filteredShifts = useMemo(() => {
    return shifts.filter((shift) => {
      const matchesFilter =
        filter === "all" || shift.status === filter;

      const matchesSearch =
        shift.title.toLowerCase().includes(search.toLowerCase()) ||
        shift.notes.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [shifts, filter, search]);

  // Open modal for creating a shift
  const openCreateModal = () => {
    setEditingShift(null);
    setForm({
      ...initialForm,
      date: getToday(),
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  // Open modal for editing a shift
  const openEditModal = (shift: WorkShift) => {
    setEditingShift(shift);

    setForm({
      title: shift.title,
      date: shift.date.slice(0, 10),
      durationHours: String(shift.durationHours),
      hourlyRate: String(shift.hourlyRate),
      notes: shift.notes || "",
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  // Handle form input changes
  const handleFormChange = (
    field: keyof ShiftForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Create or update a shift
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      title: form.title.trim(),
      date: form.date,
      durationHours: Number(form.durationHours),
      hourlyRate: Number(form.hourlyRate),
      notes: form.notes.trim(),
    };

    try {
      if (editingShift) {
        await apiRequest(
          `/work-shifts/${editingShift._id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );

        setSuccess("Work shift updated successfully.");
      } else {
        await apiRequest("/work-shifts", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("Work shift created successfully.");
      }

      setModalOpen(false);
      await fetchShifts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  // Complete a shift and add earnings to balance
  const handleComplete = async (shift: WorkShift) => {
    const earnings = shift.durationHours * shift.hourlyRate;

    const confirmed = window.confirm(
      `Complete "${shift.title}"?\n\n৳${earnings.toLocaleString("en-BD")} will be added to your income.`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(
        `/work-shifts/${shift._id}/complete`,
        {
          method: "PATCH",
        }
      );

      setSuccess(
        `Shift completed! ${formatCurrency(earnings)} added to your income.`
      );

      await fetchShifts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to complete shift."
      );
    }
  };

  // Delete a scheduled shift
  const handleDelete = async (shift: WorkShift) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${shift.title}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await apiRequest(`/work-shifts/${shift._id}`, {
        method: "DELETE",
      });

      setSuccess("Work shift deleted successfully.");
      await fetchShifts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete shift."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#09090f] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-violet-400">
              <BriefcaseBusiness size={16} />
              <span>Work management</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight">
              Your Work
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage your shifts, track your hours, and monitor your earnings.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={fetchShifts}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            <button
              onClick={openCreateModal}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium transition hover:bg-violet-500"
            >
              <Plus size={18} />
              Add Shift
            </button>
          </div>
        </div>

        {/* Alerts */}
        {error && !modalOpen && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {success}
          </div>
        )}

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-2xl border border-white/[0.07] bg-[#111119] p-5">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                <Coins size={21} />
              </div>
              <span className="text-xs text-gray-500">Completed shifts</span>
            </div>

            <p className="mt-5 text-sm text-gray-400">Total earnings</p>
            <h2 className="mt-1 text-2xl font-semibold">
              {formatCurrency(stats.totalEarnings)}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#111119] p-5">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                <CalendarDays size={21} />
              </div>
              <span className="text-xs text-gray-500">Upcoming work</span>
            </div>

            <p className="mt-5 text-sm text-gray-400">Scheduled shifts</p>
            <h2 className="mt-1 text-2xl font-semibold">
              {stats.scheduledCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#111119] p-5">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
                <CalendarCheck size={21} />
              </div>
              <span className="text-xs text-gray-500">Finished work</span>
            </div>

            <p className="mt-5 text-sm text-gray-400">Completed shifts</p>
            <h2 className="mt-1 text-2xl font-semibold">
              {stats.completedCount}
            </h2>
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-[#111119] p-5">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-amber-500/10 p-3 text-amber-400">
                <Clock3 size={21} />
              </div>
              <span className="text-xs text-gray-500">Scheduled earnings</span>
            </div>

            <p className="mt-5 text-sm text-gray-400">Expected earnings</p>
            <h2 className="mt-1 text-2xl font-semibold">
              {formatCurrency(stats.expectedEarnings)}
            </h2>
          </div>
        </div>

        {/* Completed hours */}
        <div className="flex items-center gap-3 rounded-2xl border border-violet-500/20 bg-gradient-to-r from-violet-500/[0.10] to-transparent p-5">
          <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
            <Clock3 size={22} />
          </div>

          <div>
            <p className="text-sm text-gray-400">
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
              <p className="mt-1 text-sm text-gray-500">
                View and manage your work schedule.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                type="text"
                placeholder="Search shifts..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#111119] py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-gray-600 focus:border-violet-500/50"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "all", label: "All shifts" },
                { value: "scheduled", label: "Scheduled" },
                { value: "completed", label: "Completed" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                onClick={() => setFilter(item.value)}
                className={`rounded-lg px-4 py-2 text-sm transition ${
                  filter === item.value
                    ? "bg-violet-600 text-white"
                    : "border border-white/10 bg-white/[0.03] text-gray-400 hover:bg-white/[0.08]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Loading */}
          {loading ? (
            <div className="flex min-h-52 items-center justify-center gap-3 text-gray-400">
              <Loader2 size={22} className="animate-spin" />
              Loading your shifts...
            </div>
          ) : filteredShifts.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#111119] px-5 text-center">
              <div className="rounded-2xl bg-violet-500/10 p-4 text-violet-400">
                <BriefcaseBusiness size={28} />
              </div>

              <h3 className="mt-4 text-lg font-medium">
                {shifts.length === 0
                  ? "No shifts yet"
                  : "No matching shifts"}
              </h3>

              <p className="mt-2 max-w-sm text-sm text-gray-500">
                {shifts.length === 0
                  ? "Start tracking your work by adding your first shift."
                  : "Try changing your filters or search query."}
              </p>

              {shifts.length === 0 && (
                <button
                  onClick={openCreateModal}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium hover:bg-violet-500"
                >
                  <Plus size={17} />
                  Add your first shift
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">

              {filteredShifts.map((shift) => {
                const earnings =
                  shift.durationHours * shift.hourlyRate;

                const isCompleted = shift.status === "completed";

                return (
                  <article
                    key={shift._id}
                    className="rounded-2xl border border-white/[0.07] bg-[#111119] p-5 transition hover:border-violet-500/30"
                  >
                    <div className="flex items-start justify-between gap-3">

                      <div className="flex min-w-0 items-start gap-3">
                        <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                          <BriefcaseBusiness size={21} />
                        </div>

                        <div className="min-w-0">
                          <h3 className="truncate font-semibold">
                            {shift.title}
                          </h3>

                          <p className="mt-1 text-sm text-gray-500">
                            {formatDate(shift.date)}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                          isCompleted
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-amber-500/10 text-amber-400"
                        }`}
                      >
                        {isCompleted ? "Completed" : "Scheduled"}
                      </span>
                    </div>

                    <div className="my-5 grid grid-cols-2 gap-3">

                      <div className="rounded-xl bg-white/[0.035] p-3">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Clock3 size={14} />
                          Duration
                        </div>

                        <p className="mt-2 font-semibold">
                          {shift.durationHours} hours
                        </p>
                      </div>

                      <div className="rounded-xl bg-white/[0.035] p-3">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <CircleDollarSign size={14} />
                          Hourly rate
                        </div>

                        <p className="mt-2 font-semibold">
                          {formatCurrency(shift.hourlyRate)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/[0.07] pt-4">
                      <div>
                        <p className="text-xs text-gray-500">
                          {isCompleted ? "Earned" : "Expected earnings"}
                        </p>

                        <p className="mt-1 text-xl font-semibold text-emerald-400">
                          {formatCurrency(earnings)}
                        </p>
                      </div>

                      {isCompleted ? (
                        <div className="flex items-center gap-2 text-xs text-emerald-400">
                          <CheckCircle2 size={17} />
                          Added to balance
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditModal(shift)}
                            title="Edit shift"
                            className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:bg-white/10 hover:text-white"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => handleDelete(shift)}
                            title="Delete shift"
                            className="rounded-lg border border-white/10 p-2.5 text-gray-400 transition hover:bg-red-500/10 hover:text-red-400"
                          >
                            <Trash2 size={16} />
                          </button>

                          <button
                            onClick={() => handleComplete(shift)}
                            className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-medium transition hover:bg-violet-500"
                          >
                            <CheckCircle2 size={15} />
                            Complete
                          </button>
                        </div>
                      )}
                    </div>

                    {shift.notes && (
                      <div className="mt-4 border-t border-white/[0.07] pt-3">
                        <p className="text-xs text-gray-500">Notes</p>
                        <p className="mt-1 text-sm text-gray-400">
                          {shift.notes}
                        </p>
                      </div>
                    )}

                    {isCompleted && shift.completedAt && (
                      <p className="mt-3 text-xs text-gray-600">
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

      {/* Add / Edit Shift Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-lg rounded-2xl border border-white/10 bg-[#111119] p-6 shadow-2xl shadow-black/40">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">
                  {editingShift ? "Edit shift" : "Add a work shift"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Enter your work details below.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Shift title
                </label>

                <input
                  type="text"
                  required
                  placeholder="e.g. Part-time Developer"
                  value={form.title}
                  onChange={(event) =>
                    handleFormChange("title", event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none transition placeholder:text-gray-600 focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Work date
                </label>

                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(event) =>
                    handleFormChange("date", event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Duration (hours)
                  </label>

                  <input
                    type="number"
                    required
                    min="0.1"
                    step="0.1"
                    placeholder="6"
                    value={form.durationHours}
                    onChange={(event) =>
                      handleFormChange("durationHours", event.target.value)
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Hourly rate (৳)
                  </label>

                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    placeholder="250"
                    value={form.hourlyRate}
                    onChange={(event) =>
                      handleFormChange("hourlyRate", event.target.value)
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-gray-300">
                  Notes <span className="text-gray-600">(optional)</span>
                </label>

                <textarea
                  rows={3}
                  placeholder="Any additional details..."
                  value={form.notes}
                  onChange={(event) =>
                    handleFormChange("notes", event.target.value)
                  }
                  className="w-full resize-none rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-sm outline-none transition placeholder:text-gray-600 focus:border-violet-500"
                />
              </div>

              {/* Earnings preview */}
              {Number(form.durationHours) > 0 &&
                Number(form.hourlyRate) > 0 && (
                  <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.07] p-4">
                    <p className="text-xs text-gray-400">
                      Expected earnings
                    </p>

                    <p className="mt-1 text-xl font-semibold text-violet-300">
                      {formatCurrency(
                        Number(form.durationHours) *
                        Number(form.hourlyRate)
                      )}
                    </p>
                  </div>
                )}

              {error && modalOpen && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 text-sm font-medium transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Plus size={17} />
                    {editingShift ? "Save changes" : "Create shift"}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
