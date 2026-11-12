
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Clock3,
  AlertCircle,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  ListTodo,
  BookOpen,
  User,
  Code2,
  Layers,
  RefreshCw,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Category = "academic" | "personal" | "project" | "other";
type Priority = "low" | "medium" | "high";
type Status = "pending" | "completed";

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

type SingleTaskResponse = {
  success: boolean;
  assignment: Task;
  message: string;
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

const categories: {
  value: Category | "all";
  label: string;
  icon: typeof Layers;
}[] = [
  { value: "all", label: "All tasks", icon: Layers },
  { value: "academic", label: "Academic", icon: BookOpen },
  { value: "personal", label: "Personal", icon: User },
  { value: "project", label: "Projects", icon: Code2 },
  { value: "other", label: "Other", icon: ListTodo },
];

const priorityStyles: Record<Priority, string> = {
  low: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  medium: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  high: "bg-rose-500/10 text-rose-500 border-rose-500/20",
};

const categoryStyles: Record<Category, string> = {
  academic: "bg-violet-500/10 text-violet-500",
  personal: "bg-sky-500/10 text-sky-500",
  project: "bg-fuchsia-500/10 text-fuchsia-500",
  other: "bg-slate-500/10 text-slate-500",
};

const formatDate = (date: string) => {
  if (!date) return "No deadline";

  const [year, month, day] = date.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const isOverdue = (task: Task) => {
  if (!task.dueDate || task.status === "completed") return false;

  const today = new Date();
  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return task.dueDate < todayKey;
};

const getCourseName = (courseId: Task["courseId"]) => {
  if (!courseId || typeof courseId === "string") return "";
  return courseId.name;
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeCategory, setActiveCategory] = useState<
    Category | "all"
  >("all");

  const [statusFilter, setStatusFilter] = useState<
    "all" | Status | "overdue"
  >("all");

  const [priorityFilter, setPriorityFilter] = useState<
    "all" | Priority
  >("all");

  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setError("");

      const response = await apiRequest<TaskResponse>("/assignments");

      setTasks(response.assignments || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load tasks."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesCategory =
        activeCategory === "all" ||
        task.category === activeCategory;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "overdue"
          ? isOverdue(task)
          : task.status === statusFilter);

      const matchesPriority =
        priorityFilter === "all" ||
        task.priority === priorityFilter;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        task.title.toLowerCase().includes(searchText) ||
        task.description.toLowerCase().includes(searchText);

      return (
        matchesCategory &&
        matchesStatus &&
        matchesPriority &&
        matchesSearch
      );
    });
  }, [tasks, activeCategory, statusFilter, priorityFilter, search]);

  const pendingCount = tasks.filter(
    (task) => task.status === "pending"
  ).length;

  const completedCount = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const overdueCount = tasks.filter(isOverdue).length;

  const openCreateModal = () => {
    setEditingTask(null);
    setForm(emptyForm);
    setModalOpen(true);
    setError("");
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
    setError("");
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingTask(null);
    setForm(emptyForm);
  };

  const saveTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("Please enter a task title.");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      ...form,
      title: form.title.trim(),
    };

    try {
      if (editingTask) {
        await apiRequest<SingleTaskResponse>(
          `/assignments/${editingTask._id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );

        toast.success("Task updated successfully.");
      } else {
        await apiRequest<SingleTaskResponse>("/assignments", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        toast.success("Task created successfully.");
      }

      setModalOpen(false);
      setEditingTask(null);
      setForm(emptyForm);

      await loadTasks();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save task."
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    const newStatus: Status =
      task.status === "completed" ? "pending" : "completed";

    try {
      await apiRequest<SingleTaskResponse>(
        `/assignments/${task._id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: newStatus }),
        }
      );

      setTasks((previous) =>
        previous.map((item) =>
          item._id === task._id
            ? { ...item, status: newStatus }
            : item
        )
      );

      if (newStatus === "completed") {
        toast.success("Task completed.");
      } else {
        toast.info("Task marked as pending.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update task."
      );
    }
  };

  const deleteTask = async () => {
    if (!taskToDelete || deleting) return;

    setDeleting(true);

    try {
      await apiRequest<{ success: boolean }>(
        `/assignments/${taskToDelete._id}`,
        { method: "DELETE" }
      );

      setTasks((previous) =>
        previous.filter((item) => item._id !== taskToDelete._id)
      );

      toast.success("Task deleted successfully.");
      setTaskToDelete(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not delete task."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 px-4 py-6 text-base-content sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Header */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-violet-500">
              <ListTodo size={16} />
              Personal workspace
            </div>

            <h1 className="text-3xl font-semibold tracking-tight">
              Tasks
            </h1>

            <p className="mt-2 text-sm text-base-content/60">
              Keep track of everything you need to get done.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={loadTasks}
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
              Add task
            </button>
          </div>
        </div>

        {/* Error */}
        {error && !modalOpen && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
            <span>{error}</span>
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard
            label="Total tasks"
            value={tasks.length}
            icon={<Layers size={19} />}
            color="violet"
          />

          <SummaryCard
            label="Pending"
            value={pendingCount}
            icon={<Clock3 size={19} />}
            color="amber"
          />

          <SummaryCard
            label="Completed"
            value={completedCount}
            icon={<CheckCircle2 size={19} />}
            color="emerald"
          />

          <SummaryCard
            label="Overdue"
            value={overdueCount}
            icon={<AlertCircle size={19} />}
            color="rose"
          />
        </div>

        {/* Category filters */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Categories</h2>
            <span className="text-xs text-base-content/50">
              {tasks.length} tasks
            </span>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((category) => {
              const Icon = category.icon;
              const active = activeCategory === category.value;

              return (
                <button
                  type="button"
                  key={category.value}
                  onClick={() => setActiveCategory(category.value)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm transition ${
                    active
                      ? "bg-violet-600 text-white"
                      : "border border-base-300 bg-base-100 text-base-content/60 hover:bg-base-300"
                  }`}
                >
                  <Icon size={16} />
                  {category.label}

                  {category.value !== "all" && (
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-base-300 text-base-content/70"
                    }`}>
                      {
                        tasks.filter(
                          (task) => task.category === category.value
                        ).length
                      }
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Task list */}
        <section className="overflow-hidden rounded-2xl border border-base-300 bg-base-100">
          <div className="space-y-4 border-b border-base-300 p-4 sm:p-5">
            <div>
              <h2 className="text-lg font-semibold">Your tasks</h2>
              <p className="mt-1 text-sm text-base-content/50">
                Manage your tasks and track your progress.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative sm:col-span-2 lg:col-span-1">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search tasks..."
                  className="w-full rounded-xl border border-base-300 bg-base-200 py-3 pl-10 pr-3 text-sm text-base-content outline-none transition placeholder:text-base-content/40 focus:border-violet-500/50"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as typeof statusFilter
                  )
                }
                className="rounded-xl border border-base-300 bg-base-200 px-3 py-3 text-sm text-base-content outline-none focus:border-violet-500/50"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="overdue">Overdue</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(event) =>
                  setPriorityFilter(
                    event.target.value as typeof priorityFilter
                  )
                }
                className="rounded-xl border border-base-300 bg-base-200 px-3 py-3 text-sm text-base-content outline-none focus:border-violet-500/50"
              >
                <option value="all">All priorities</option>
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPriorityFilter("all");
                  setActiveCategory("all");
                }}
                className="rounded-xl border border-base-300 px-3 py-3 text-sm text-base-content/60 transition hover:bg-base-200"
              >
                Clear filters
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-sm text-base-content/60">
              <RefreshCw size={18} className="animate-spin" />
              Loading tasks...
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-20 text-center">
              <div className="mb-4 rounded-2xl bg-violet-500/10 p-4 text-violet-500">
                <ListTodo size={28} />
              </div>

              <h3 className="font-semibold">No tasks found</h3>

              <p className="mt-2 max-w-sm text-sm text-base-content/50">
                {tasks.length === 0
                  ? "You haven't added any tasks yet. Create your first task to get started."
                  : "Try changing your filters or search for something else."}
              </p>

              {tasks.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-500"
                >
                  <Plus size={17} />
                  Create your first task
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-base-300">
              {filteredTasks.map((task) => (
                <TaskRow
                  key={task._id}
                  task={task}
                  onToggle={() => toggleTaskStatus(task)}
                  onEdit={() => openEditModal(task)}
                  onDelete={() => setTaskToDelete(task)}
                />
              ))}
            </div>
          )}

          {!loading && filteredTasks.length > 0 && (
            <div className="border-t border-base-300 px-5 py-3 text-xs text-base-content/50">
              Showing {filteredTasks.length} of {tasks.length} tasks
            </div>
          )}
        </section>

        {/* Create / Edit modal */}
        <Dialog
          open={modalOpen}
          onOpenChange={(open) => {
            if (open) {
              setModalOpen(true);
            } else {
              closeModal();
            }
          }}
        >
          <DialogContent
            className="max-h-[90vh] max-w-lg overflow-y-auto border border-base-300 bg-base-100 p-5 text-base-content sm:p-6"
            onEscapeKeyDown={(event) => {
              if (saving) event.preventDefault();
            }}
            onPointerDownOutside={(event) => {
              if (saving) event.preventDefault();
            }}
          >
            <form onSubmit={saveTask} className="space-y-5">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">
                  {editingTask ? "Edit task" : "Create a task"}
                </DialogTitle>
                <DialogDescription className="text-base-content/60">
                  Add the details of your task.
                </DialogDescription>
              </DialogHeader>

              {error && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-500">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-base-content/80">
                  Task title *
                </label>

                <input
                  required
                  autoFocus
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="What do you need to do?"
                  className="w-full rounded-xl border border-base-300 bg-base-200 px-4 py-3 text-sm text-base-content outline-none placeholder:text-base-content/40 focus:border-violet-500/50"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-base-content/80">
                  Description
                </label>

                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      description: event.target.value,
                    })
                  }
                  placeholder="Add some details..."
                  className="w-full resize-none rounded-xl border border-base-300 bg-base-200 px-4 py-3 text-sm text-base-content outline-none placeholder:text-base-content/40 focus:border-violet-500/50"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-base-content/80">
                    Category
                  </label>

                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        category: event.target.value as Category,
                      })
                    }
                    className="w-full rounded-xl border border-base-300 bg-base-200 px-3 py-3 text-sm text-base-content outline-none focus:border-violet-500/50"
                  >
                    <option value="academic">Academic</option>
                    <option value="personal">Personal</option>
                    <option value="project">Project</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-base-content/80">
                    Priority
                  </label>

                  <select
                    value={form.priority}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        priority: event.target.value as Priority,
                      })
                    }
                    className="w-full rounded-xl border border-base-300 bg-base-200 px-3 py-3 text-sm text-base-content outline-none focus:border-violet-500/50"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-base-content/80">
                  Due date
                </label>

                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm({ ...form, dueDate: event.target.value })
                  }
                  className="w-full rounded-xl border border-base-300 bg-base-200 px-4 py-3 text-sm text-base-content outline-none focus:border-violet-500/50"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-base-300 px-5 py-3 text-sm text-base-content/70 transition hover:bg-base-200 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingTask
                      ? "Save changes"
                      : "Create task"}
                </button>
              </div>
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
              ? `Are you sure you want to delete "${taskToDelete.title}"? This action cannot be undone.`
              : "This action cannot be undone."
          }
          confirmText="Delete task"
          cancelText="Keep task"
          onConfirm={deleteTask}
          isLoading={deleting}
          variant="danger"
        />
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: "violet" | "amber" | "emerald" | "rose";
}) {
  const styles = {
    violet: "bg-violet-500/10 text-violet-500",
    amber: "bg-amber-500/10 text-amber-500",
    emerald: "bg-emerald-500/10 text-emerald-500",
    rose: "bg-rose-500/10 text-rose-500",
  };

  return (
    <div className="rounded-2xl border border-base-300 bg-base-100 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-base-content/60 sm:text-sm">
          {label}
        </span>

        <div className={`rounded-xl p-2 ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold tabular-nums sm:text-3xl">
        {value}
      </p>
    </div>
  );
}

function TaskRow({
  task,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const overdue = isOverdue(task);
  const courseName = getCourseName(task.courseId);

  return (
    <div className="group flex gap-3 px-4 py-4 transition hover:bg-base-200 sm:items-center sm:px-5">
      <button
        onClick={onToggle}
        title={
          task.status === "completed"
            ? "Mark as pending"
            : "Mark as completed"
        }
        className={`mt-0.5 shrink-0 transition ${
          task.status === "completed"
            ? "text-emerald-500"
            : "text-base-content/30 hover:text-violet-500"
        }`}
      >
        {task.status === "completed" ? (
          <CheckCircle2 size={22} />
        ) : (
          <Circle size={22} />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={`break-words text-sm font-semibold ${
              task.status === "completed"
                ? "text-base-content/40 line-through"
                : "text-base-content"
            }`}
          >
            {task.title}
          </h3>

          {overdue && (
            <span className="rounded-md bg-rose-500/10 px-2 py-1 text-[10px] font-medium text-rose-500">
              OVERDUE
            </span>
          )}
        </div>

        {task.description && (
          <p className="mt-1 line-clamp-2 text-xs text-base-content/60">
            {task.description}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-md px-2 py-1 text-[10px] font-medium capitalize ${
              categoryStyles[task.category]
            }`}
          >
            {task.category}
          </span>

          <span
            className={`rounded-md border px-2 py-1 text-[10px] font-medium capitalize ${
              priorityStyles[task.priority]
            }`}
          >
            {task.priority}
          </span>

          {courseName && (
            <span className="text-[11px] text-base-content/60">
              {courseName}
            </span>
          )}

          <span
            className={`flex items-center gap-1 text-[11px] ${
              overdue ? "text-rose-500" : "text-base-content/60"
            }`}
          >
            <CalendarDays size={12} />
            {formatDate(task.dueDate)}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 self-start sm:self-center">
        <button
          onClick={onEdit}
          title="Edit task"
          className="rounded-lg p-2 text-base-content/50 transition hover:bg-violet-500/10 hover:text-violet-500"
        >
          <Pencil size={16} />
        </button>

        <button
          onClick={onDelete}
          title="Delete task"
          className="rounded-lg p-2 text-base-content/50 transition hover:bg-rose-500/10 hover:text-rose-500"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}
