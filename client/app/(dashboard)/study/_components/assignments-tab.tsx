"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  ClipboardList,
  Plus,
  Trash2,
} from "lucide-react";

import { useFormatters } from "@/hooks/useFormatters";
import EmptyState from "@/components/ui/empty-state";
import SearchInput from "@/components/ui/search-input";
import SegmentedControl from "@/components/ui/segmented-control";

import {
  byUrgency,
  formatDue,
  getCourseName,
  iconButton,
  isOverdue,
  overdueText,
  primaryButton,
  priorityDot,
  secondaryButton,
  type Assignment,
} from "../_lib";

type Filter = "all" | "pending" | "completed" | "high";

const filterOptions: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "To do" },
  { value: "completed", label: "Done" },
  { value: "high", label: "High" },
];

type AssignmentsTabProps = {
  loading: boolean;
  assignments: Assignment[];
  onAdd: () => void;
  onToggle: (assignment: Assignment) => void;
  onEdit: (assignment: Assignment) => void;
  onDelete: (assignment: Assignment) => void;
};

export default function AssignmentsTab({
  loading,
  assignments,
  onAdd,
  onToggle,
  onEdit,
  onDelete,
}: AssignmentsTabProps) {
  const today = useFormatters().todayKey();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "high"
          ? assignment.priority === "high"
          : assignment.status === filter);

      const matchesSearch =
        !query ||
        assignment.title.toLowerCase().includes(query) ||
        (assignment.description || "").toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [assignments, filter, search]);

  // Overdue first, then the rest of what is left, then what is done.
  const sections = useMemo(() => {
    const overdue = filtered
      .filter((a) => isOverdue(a, today))
      .sort(byUrgency);
    const todo = filtered
      .filter((a) => a.status === "pending" && !isOverdue(a, today))
      .sort(byUrgency);
    const done = filtered
      .filter((a) => a.status === "completed")
      .sort((a, b) => (b.dueDate || "").localeCompare(a.dueDate || ""));

    return [
      { key: "overdue", label: "Overdue", items: overdue },
      { key: "todo", label: "To do", items: todo },
      { key: "done", label: "Done", items: done },
    ].filter((section) => section.items.length > 0);
  }, [filtered, today]);

  const hasFilters = filter !== "all" || search.trim() !== "";

  return (
    <div className="space-y-5">
      <button type="button" onClick={onAdd} className={`${primaryButton} w-full lg:w-auto`}>
        <Plus size={18} aria-hidden="true" />
        Add assignment
      </button>

      <section
        aria-label="Assignments"
        className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
      >
        <div className="space-y-3 border-b border-base-300 p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Your assignments</h2>
            {!loading && (
              <p className="text-sm text-base-content/60" aria-live="polite">
                {filtered.length} {filtered.length === 1 ? "assignment" : "assignments"}
              </p>
            )}
          </div>

          <SegmentedControl
            label="Filter assignments"
            options={filterOptions}
            value={filter}
            onChange={setFilter}
          />

          <SearchInput
            label="Search assignments"
            placeholder="Search title or description"
            value={search}
            onChange={setSearch}
          />
        </div>

        {loading ? (
          <ul aria-hidden="true" className="divide-y divide-base-300">
            {[0, 1, 2].map((item) => (
              <li key={item} className="flex items-start gap-3 px-4 py-4">
                <div className="h-6 w-6 shrink-0 animate-pulse motion-reduce:animate-none rounded-full bg-base-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
                  <div className="h-3 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
                </div>
              </li>
            ))}
          </ul>
        ) : filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<ClipboardList size={24} />}
              title={assignments.length === 0 ? "No assignments yet" : "Nothing matches"}
              description={
                assignments.length === 0
                  ? "Add your first assignment to start tracking deadlines."
                  : "Change the filter or search to see more."
              }
              action={
                assignments.length === 0 ? (
                  <button type="button" onClick={onAdd} className={secondaryButton}>
                    <Plus size={17} aria-hidden="true" />
                    Add assignment
                  </button>
                ) : hasFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFilter("all");
                      setSearch("");
                    }}
                    className={secondaryButton}
                  >
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          sections.map((section) => (
            <div key={section.key}>
              <h3
                className={`bg-base-200/60 px-4 py-2 text-xs font-semibold ${
                  section.key === "overdue" ? overdueText : "text-base-content/60"
                }`}
              >
                {section.label} · {section.items.length}
              </h3>

              <ul className="divide-y divide-base-300">
                {section.items.map((assignment) => (
                  <AssignmentRow
                    key={assignment._id}
                    assignment={assignment}
                    onToggle={() => onToggle(assignment)}
                    onEdit={() => onEdit(assignment)}
                    onDelete={() => onDelete(assignment)}
                  />
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

function AssignmentRow({
  assignment,
  onToggle,
  onEdit,
  onDelete,
}: {
  assignment: Assignment;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const done = assignment.status === "completed";
  const fmt = useFormatters();
  const overdue = isOverdue(assignment, fmt.todayKey());
  const courseName = getCourseName(assignment.courseId);

  return (
    <li className="flex items-start gap-1 px-2 py-1.5">
      <button
        type="button"
        onClick={onToggle}
        aria-label={
          done
            ? `Move back to To do: ${assignment.title}`
            : `Mark done: ${assignment.title}`
        }
        className={`${iconButton} ${
          done ? "text-emerald-600 dark:text-emerald-400" : "hover:text-primary"
        }`}
      >
        {done ? <CheckCircle2 size={24} /> : <Circle size={24} />}
      </button>

      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit assignment: ${assignment.title}`}
        className="min-w-0 flex-1 rounded-xl px-1 py-2.5 text-left transition-colors hover:bg-base-200/60 active:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <p
          className={`font-medium [overflow-wrap:anywhere] ${
            done ? "text-base-content/50 line-through" : ""
          }`}
        >
          {assignment.title}
        </p>

        {assignment.description && (
          <p className="mt-0.5 line-clamp-2 text-sm text-base-content/70 [overflow-wrap:anywhere]">
            {assignment.description}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/70">
          <span
            className={`flex items-center gap-1 ${
              overdue ? `font-medium ${overdueText}` : ""
            }`}
          >
            <CalendarDays size={13} aria-hidden="true" />
            {formatDue(assignment, fmt)}
          </span>

          <span className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${priorityDot[assignment.priority]}`}
              aria-hidden="true"
            />
            <span className="capitalize">{assignment.priority}</span>
            <span className="sr-only"> priority</span>
          </span>

          {courseName && <span className="[overflow-wrap:anywhere]">{courseName}</span>}
        </div>
      </button>

      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete assignment: ${assignment.title}`}
        className={`${iconButton} hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400`}
      >
        <Trash2 size={17} />
      </button>
    </li>
  );
}
