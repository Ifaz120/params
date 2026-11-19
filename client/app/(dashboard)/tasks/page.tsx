"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  ListTodo,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { dayKey, type Formatters } from "@/lib/format";
import { useFormatters } from "@/hooks/useFormatters";

import ConfirmDialog from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

type Category = "academic" | "personal" | "project" | "other";
type Priority = "low" | "medium" | "high";
type Status = "pending" | "completed";
type StatusFilter = "all" | "pending" | "overdue" | "completed";

type Course = {
  _id: string;
  name: string;
  code?: string;
};

type Task = {
  _id: string;
  title: string;
  description: string;
  category: Category;
  courseId: Course | string | null;
  dueDate: string;
  priority: Priority;
  status: Status;
  createdAt: string;
};

type TaskResponse = {
  success: boolean;
  assignments: Task[];
  count: number;
};

type TaskForm = {
  title: string;
  description: string;
  category: Category;
  dueDate: string;
  priority: Priority;
};

const emptyForm: TaskForm = {
  title: "",
  description: "",
  category: "personal",
  dueDate: "",
  priority: "medium",
};

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "To do" },
  { value: "overdue", label: "Overdue" },
  { value: "completed", label: "Done" },
];

const priorityOptions: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

// Selected-state colours for the priority picker in the form.
const priorityActive: Record<Priority, string> = {
  low: "bg-emerald-500/15 text-emerald-700 shadow-sm dark:text-emerald-300",
  medium: "bg-amber-500/15 text-amber-800 shadow-sm dark:text-amber-300",
  high: "bg-rose-500/15 text-rose-700 shadow-sm dark:text-rose-300",
};

const priorityDot: Record<Priority, string> = {
  low: "bg-emerald-500",
  medium: "bg-amber-500",
  high: "bg-rose-500",
};

const categoryLabels: Record<Category, string> = {
  academic: "Academic",
  personal: "Personal",
  project: "Project",
  other: "Other",
};

const overdueText = "text-rose-700 dark:text-rose-400";

const selectClasses =
  "min-h-11 w-full rounded-xl border border-base-300 bg-base-100 px-3 text-sm text-base-content outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

const iconButton =
  "press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-base-content/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

// `today` is today's "YYYY-MM-DD" in the person's saved timezone.
const isOverdue = (task: Task, today: string) => {
  if (!task.dueDate || task.status === "completed") return false;
  return task.dueDate < today;
};

const getCourseName = (courseId: Task["courseId"]) => {
  if (!courseId || typeof courseId === "string") return "";
  return courseId.name;
};

// "No deadline", "Due today", "Due tomorrow", or "Due Tue, 18 Nov".
const formatDue = (task: Task, fmt: Formatters) => {
  if (!task.dueDate) return "No deadline";

  const key = dayKey(task.dueDate);

  if (key === fmt.todayKey()) return "Due today";
  if (key === fmt.tomorrowKey()) return "Due tomorrow";

  return `${isOverdue(task, fmt.todayKey()) ? "Was due" : "Due"} ${fmt.formatWeekdayDate(task.dueDate)}`;
};

// Soonest deadline first; tasks without one go last; high priority breaks ties.
const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

const byUrgency = (a: Task, b: Task) => {
  if (a.dueDate !== b.dueDate) {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }
  return priorityRank[a.priority] - priorityRank[b.priority];
};

// useSearchParams needs a Suspense boundary, so the page is wrapped below.
function TasksContent() {
  // "Today" follows the saved timezone.
  const fmt = useFormatters();
  const today = fmt.todayKey();

  // Home's "Task" shortcut links here with ?new=1 to open the form.
  const openForm = useSearchParams().get("new") === "1";

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<Category | "all">(
    "all"
  );
  const [priorityFilter, setPriorityFilter] = useState<Priority | "all">(
    "all"
  );
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(openForm);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setLoadError("");

      const response = await apiRequest<TaskResponse>("/assignments");

      setTasks(response.assignments || []);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Could not load tasks."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const stats = useMemo(() => {
    const done = tasks.filter((task) => task.status === "completed").length;

    return {
      total: tasks.length,
      done,
      pending: tasks.length - done,
      overdue: tasks.filter((task) => isOverdue(task, today)).length,
    };
  }, [tasks, today]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "overdue"
          ? isOverdue(task, today)
          : task.status === statusFilter);

      const matchesCategory =
        categoryFilter === "all" || task.category === categoryFilter;

      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;

      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description || "").toLowerCase().includes(query);

      return (
        matchesStatus && matchesCategory && matchesPriority && matchesSearch
      );
    });
  }, [tasks, statusFilter, categoryFilter, priorityFilter, search, today]);

  // Overdue first, then the rest of what is left to do, then what is done.
  const sections = useMemo(() => {
    const overdue = filteredTasks
      .filter((task) => isOverdue(task, today))
      .sort(byUrgency);

    const todo = filteredTasks
      .filter((task) => task.status === "pending" && !isOverdue(task, today))
      .sort(byUrgency);

    const done = filteredTasks
      .filter((task) => task.status === "completed")
      .sort((a, b) => (b.dueDate || "").localeCompare(a.dueDate || ""));

    return [
      { key: "overdue", label: "Overdue", items: overdue },
      { key: "todo", label: "To do", items: todo },
      { key: "done", label: "Done", items: done },
    ].filter((section) => section.items.length > 0);
  }, [filteredTasks, today]);

  const hasFilters =
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    priorityFilter !== "all" ||
    search.trim() !== "";

  const clearFilters = () => {
    setStatusFilter("all");
    setCategoryFilter("all");
    setPriorityFilter("all");
    setSearch("");
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);

    setForm({
      title: task.title,
      description: task.description || "",
      category: task.category,
      dueDate: task.dueDate || "",
      priority: task.priority,
    });

    setModalOpen(true);
  };

  const saveTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim()) {
      notify.error("Enter a task title.");
      return;
    }

    setSaving(true);

    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
    };

    try {
      if (editingTask) {
        await apiRequest(`/assignments/${editingTask._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });

        notify.success("Task updated.");
      } else {
        await apiRequest("/assignments", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        notify.success("Task added.");
      }

      setModalOpen(false);
      setEditingTask(null);
      setForm(emptyForm);

      await loadTasks();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't save this task."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    const newStatus: Status =
      task.status === "completed" ? "pending" : "completed";

    try {
      await apiRequest(`/assignments/${task._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });

      setTasks((previous) =>
        previous.map((item) =>
          item._id === task._id ? { ...item, status: newStatus } : item
        )
      );

      // Completing is the common case, so it gets an Undo. Moving a task back
      // is already the undo, so it needs no message.
      if (newStatus === "completed") {
        notify.success("Task done.", {
          label: "Undo",
          onClick: () => void toggleTaskStatus({ ...task, status: newStatus }),
        });
      }
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't update this task."
      );
    }
  };

  const deleteTask = async () => {
    if (!taskToDelete || deleting) return;

    setDeleting(true);

    try {
      await apiRequest(`/assignments/${taskToDelete._id}`, {
        method: "DELETE",
      });

      setTasks((previous) =>
        previous.filter((item) => item._id !== taskToDelete._id)
      );

      notify.success("Task deleted.");
      setTaskToDelete(null);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Couldn't delete this task."
      );
    } finally {
      setDeleting(false);
    }
  };

  const donePercent =
    stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;

  // Product tour: starts by itself on the first visit, once the tasks are in.
  const { start: startTour } = usePageTour("tasks", !loading && !loadError);

  return (
    <div className="space-y-5 text-base-content lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      {/* Left column on desktop: heading, progress, add button */}
      <div className="space-y-5 lg:sticky lg:top-6">
        <PageHeader
          title="Tasks"
          actions={
            <>
              <TourButton tour="tasks" onStart={startTour} />
              <button
                type="button"
                onClick={() => void loadTasks()}
                disabled={loading}
                aria-label="Refresh tasks"
                className="press flex h-11 w-11 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 transition-colors hover:text-base-content disabled:opacity-50"
              >
                <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              </button>
            </>
          }
        />

        {loadError && !loading && (
          <ErrorState
            title="Couldn't load your tasks"
            description={loadError}
            onRetry={() => void loadTasks()}
          />
        )}

        {/* The one bold element: what is left to do, with overdue and done */}
        <section
          aria-label="Tasks summary"
          data-tour="tasks-summary"
          className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
        >
          <p className="text-sm font-medium text-primary-content/80">
            Left to do
          </p>

          {loading ? (
            <div className="mt-2 h-10 w-24 animate-pulse rounded-lg bg-white/20" />
          ) : (
            <p className="mt-1 text-[clamp(1.75rem,8.5vw,2.5rem)] font-bold leading-tight tracking-tight tabular-nums">
              {stats.pending}
              <span className="ml-2 text-base font-medium text-primary-content/90">
                {stats.pending === 1 ? "task" : "tasks"}
              </span>
            </p>
          )}

          <div className="mt-4" aria-hidden="true">
            <div className="h-2 overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full w-full origin-left rounded-full bg-white transition-transform duration-300 ease-out motion-reduce:transition-none"
                style={{ transform: `scaleX(${donePercent / 100})` }}
              />
            </div>
          </div>

          <p className="mt-2 text-xs text-primary-content/90">
            {loading
              ? " "
              : `${stats.done} of ${stats.total} done`}
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="text-xs font-medium text-primary-content/80">
                Overdue
              </dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">
                {loading ? "…" : stats.overdue}
              </dd>
            </div>

            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="text-xs font-medium text-primary-content/80">
                Done
              </dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">
                {loading ? "…" : stats.done}
              </dd>
            </div>
          </dl>
        </section>

        <button
          type="button"
          onClick={openCreateModal}
          data-tour="tasks-add"
          className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
        >
          <Plus size={18} aria-hidden="true" />
          Add task
        </button>
      </div>

      {/* Task list */}
      <section
        aria-label="Tasks"
        className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
      >
        <div className="space-y-3 border-b border-base-300 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Your tasks</h2>

            {!loading && !loadError && (
              <p className="text-sm text-base-content/60" aria-live="polite">
                {filteredTasks.length}{" "}
                {filteredTasks.length === 1 ? "task" : "tasks"}
              </p>
            )}
          </div>

          <div data-tour="tasks-filter" className="space-y-3">
            <SegmentedControl
              label="Filter by status"
              options={statusOptions}
              value={statusFilter}
              onChange={setStatusFilter}
            />

            <SearchInput
              label="Search tasks"
              placeholder="Search title or description"
              value={search}
              onChange={setSearch}
            />

            <div className="grid grid-cols-2 gap-3">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(event) =>
                  setCategoryFilter(event.target.value as Category | "all")
                }
                className={selectClasses}
              >
                <option value="all">All categories</option>
                <option value="academic">Academic</option>
                <option value="personal">Personal</option>
                <option value="project">Project</option>
                <option value="other">Other</option>
              </select>

              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(event) =>
                  setPriorityFilter(event.target.value as Priority | "all")
                }
                className={selectClasses}
              >
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <ul aria-hidden="true" className="divide-y divide-base-300">
            {[0, 1, 2].map((item) => (
              <li key={item} className="flex items-start gap-3 px-4 py-4">
                <div className="h-6 w-6 shrink-0 animate-pulse rounded-full bg-base-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-base-200" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-base-200" />
                </div>
              </li>
            ))}
          </ul>
        ) : loadError ? (
          <p className="p-6 text-center text-sm text-base-content/60">
            Your tasks will show here once they load.
          </p>
        ) : filteredTasks.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<ListTodo size={24} />}
              title={tasks.length === 0 ? "No tasks yet" : "Nothing matches"}
              description={
                tasks.length === 0
                  ? "Add your first task to start keeping track."
                  : "Change the filters or search to see more."
              }
              action={
                tasks.length === 0 ? (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="press flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-content transition-colors hover:bg-primary/90"
                  >
                    <Plus size={17} aria-hidden="true" />
                    Add task
                  </button>
                ) : hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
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
                <h3
                  className={`bg-base-200/60 px-4 py-2 text-xs font-semibold ${
                    section.key === "overdue"
                      ? overdueText
                      : "text-base-content/60"
                  }`}
                >
                  {section.label} · {section.items.length}
                </h3>

                <ul className="divide-y divide-base-300">
                  {section.items.map((task, taskIndex) => (
                    <TaskRow
                      key={task._id}
                      tourTarget={sectionIndex === 0 && taskIndex === 0}
                      task={task}
                      onToggle={() => void toggleTaskStatus(task)}
                      onEdit={() => openEditModal(task)}
                      onDelete={() => setTaskToDelete(task)}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / edit task dialog */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          if (saving) return;

          setModalOpen(open);

          if (!open) {
            setEditingTask(null);
            setForm(emptyForm);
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
              {editingTask ? "Edit task" : "Add task"}
            </DialogTitle>

            <DialogDescription>
              {editingTask
                ? "Change the details of this task."
                : "Write down what you need to get done."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveTask} className="space-y-5">
            <FormField label="Task title" htmlFor="task-title" required>
              <input
                id="task-title"
                type="text"
                required
                maxLength={200}
                placeholder="What do you need to do?"
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                className={inputClasses}
              />
            </FormField>

            <FormField label="Description" htmlFor="task-description" hint="Optional">
              <textarea
                id="task-description"
                rows={3}
                maxLength={2000}
                placeholder="Add some details"
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                className={`${inputClasses} resize-none`}
              />
            </FormField>

            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-base-content/80">
                Priority
              </span>

              <SegmentedControl
                label="Priority"
                options={priorityOptions}
                value={form.priority}
                onChange={(priority) => setForm({ ...form, priority })}
                activeClassName={priorityActive}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Category" htmlFor="task-category">
                <select
                  id="task-category"
                  value={form.category}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value as Category,
                    })
                  }
                  className={inputClasses}
                >
                  {(Object.keys(categoryLabels) as Category[]).map((value) => (
                    <option key={value} value={value}>
                      {categoryLabels[value]}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Due date" htmlFor="task-due" hint="Optional">
                <input
                  id="task-due"
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm({ ...form, dueDate: event.target.value })
                  }
                  className={inputClasses}
                />
              </FormField>
            </div>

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
                {editingTask ? "Save changes" : "Save task"}
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!taskToDelete}
        onOpenChange={(open) => {
          if (!open && !deleting) setTaskToDelete(null);
        }}
        title="Delete this task?"
        description={
          taskToDelete
            ? `Delete "${taskToDelete.title}"? You can't undo this.`
            : "You can't undo this."
        }
        confirmText="Delete task"
        cancelText="Keep it"
        onConfirm={deleteTask}
        isLoading={deleting}
        variant="danger"
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={null}>
      <TasksContent />
    </Suspense>
  );
}

function TaskRow({
  task,
  tourTarget,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  /** True for the first row only: the product tour points at it. */
  tourTarget?: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const done = task.status === "completed";
  const fmt = useFormatters();
  const overdue = isOverdue(task, fmt.todayKey());
  const courseName = getCourseName(task.courseId);

  return (
    <li
      data-tour={tourTarget ? "tasks-row" : undefined}
      className="flex items-start gap-1 px-2 py-1.5"
    >
      {/* Big tap target around a 24px check */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={
          done ? `Move back to To do: ${task.title}` : `Mark done: ${task.title}`
        }
        className={`${iconButton} ${
          done
            ? "text-emerald-600 dark:text-emerald-400"
            : "hover:text-primary"
        }`}
      >
        {done ? <CheckCircle2 size={24} /> : <Circle size={24} />}
      </button>

      {/* The text area opens the edit form */}
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit task: ${task.title}`}
        className="min-w-0 flex-1 rounded-xl px-1 py-2.5 text-left transition-colors hover:bg-base-200/60 active:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <p
          className={`font-medium [overflow-wrap:anywhere] ${
            done ? "text-base-content/50 line-through" : ""
          }`}
        >
          {task.title}
        </p>

        {task.description && (
          <p className="mt-0.5 line-clamp-2 text-sm text-base-content/70 [overflow-wrap:anywhere]">
            {task.description}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/70">
          <span
            className={`flex items-center gap-1 ${
              overdue ? `font-medium ${overdueText}` : ""
            }`}
          >
            <CalendarDays size={13} aria-hidden="true" />
            {formatDue(task, fmt)}
          </span>

          <span className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${priorityDot[task.priority]}`}
              aria-hidden="true"
            />
            <span className="capitalize">{task.priority}</span>
            <span className="sr-only"> priority</span>
          </span>

          <span>{categoryLabels[task.category]}</span>

          {courseName && (
            <span className="[overflow-wrap:anywhere]">{courseName}</span>
          )}
        </div>
      </button>

      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete task: ${task.title}`}
        className={`${iconButton} hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400`}
      >
        <Trash2 size={17} />
      </button>
    </li>
  );
}
