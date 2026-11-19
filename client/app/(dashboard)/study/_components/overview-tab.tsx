import { CalendarDays, ClipboardList, Plus } from "lucide-react";

import { useFormatters } from "@/hooks/useFormatters";
import EmptyState from "@/components/ui/empty-state";

import {
  formatDue,
  formatTimeRange,
  isOverdue,
  overdueText,
  priorityDot,
  primaryButton,
  type Assignment,
  type RoutineEntry,
} from "../_lib";

type OverviewTabProps = {
  loading: boolean;
  pendingCount: number;
  doneCount: number;
  totalCount: number;
  overdueCount: number;
  todayClasses: RoutineEntry[];
  upcoming: Assignment[];
  onAddAssignment: () => void;
  onOpenAssignments: () => void;
  onOpenRoutine: () => void;
};

export default function OverviewTab({
  loading,
  pendingCount,
  doneCount,
  totalCount,
  overdueCount,
  todayClasses,
  upcoming,
  onAddAssignment,
  onOpenAssignments,
  onOpenRoutine,
}: OverviewTabProps) {
  const fmt = useFormatters();
  const donePercent =
    totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-5 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-5">
        {/* The one bold element: what is left to do */}
        <section
          aria-label="Study summary"
          data-tour="study-summary"
          className="overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-secondary p-5 text-primary-content shadow-lg shadow-primary/20"
        >
          <p className="text-sm font-medium text-primary-content/90">
            Assignments left
          </p>

          {loading ? (
            <div className="mt-2 h-10 w-24 animate-pulse motion-reduce:animate-none rounded-lg bg-white/20" />
          ) : (
            <p className="mt-1 text-[clamp(1.75rem,8.5vw,2.5rem)] font-bold leading-tight tracking-tight tabular-nums">
              {pendingCount}
              <span className="ml-2 text-base font-medium text-primary-content/90">
                {pendingCount === 1 ? "assignment" : "assignments"}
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
            {loading ? " " : `${doneCount} of ${totalCount} done`}
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="text-xs font-medium text-primary-content/90">
                Overdue
              </dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">
                {loading ? "…" : overdueCount}
              </dd>
            </div>

            <div className="min-w-0 rounded-2xl bg-white/15 px-3.5 py-3">
              <dt className="text-xs font-medium text-primary-content/90">
                Classes today
              </dt>
              <dd className="mt-1 text-base font-semibold tabular-nums">
                {loading ? "…" : todayClasses.length}
              </dd>
            </div>
          </dl>
        </section>

        <button
          type="button"
          onClick={onAddAssignment}
          data-tour="study-add"
          className={`${primaryButton} w-full`}
        >
          <Plus size={18} aria-hidden="true" />
          Add assignment
        </button>
      </div>

      <div className="space-y-5">
        <section
          aria-label="Today's classes"
          data-tour="study-classes"
          className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
        >
          <CardHeader
            title="Today's classes"
            actionLabel="Routine"
            onAction={onOpenRoutine}
          />

          {loading ? (
            <SkeletonRows />
          ) : todayClasses.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<CalendarDays size={24} />}
                title="No classes today"
                description="Add classes to your academic routine and they will show here."
              />
            </div>
          ) : (
            <ul className="divide-y divide-base-300">
              {todayClasses.map((entry, index) => (
                <li key={entry._id || index} className="flex gap-3 px-4 py-3.5">
                  <p className="w-24 shrink-0 text-sm font-medium tabular-nums text-primary">
                    {formatTimeRange(entry.startTime, entry.endTime)}
                  </p>
                  <div className="min-w-0">
                    <p className="font-medium [overflow-wrap:anywhere]">
                      {entry.title}
                    </p>
                    {entry.notes && (
                      <p className="mt-0.5 text-sm text-base-content/70 [overflow-wrap:anywhere]">
                        {entry.notes}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-label="Next deadlines"
          className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
        >
          <CardHeader
            title="Next deadlines"
            actionLabel="All assignments"
            onAction={onOpenAssignments}
          />

          {loading ? (
            <SkeletonRows />
          ) : upcoming.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<ClipboardList size={24} />}
                title="No deadlines coming up"
                description="Assignments with a due date will show here, soonest first."
              />
            </div>
          ) : (
            <ul className="divide-y divide-base-300">
              {upcoming.map((assignment) => (
                <li
                  key={assignment._id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="font-medium [overflow-wrap:anywhere]">
                      {assignment.title}
                    </p>
                    <p
                      className={`mt-0.5 text-sm ${
                        isOverdue(assignment, fmt.todayKey())
                          ? `font-medium ${overdueText}`
                          : "text-base-content/70"
                      }`}
                    >
                      {formatDue(assignment, fmt)}
                    </p>
                  </div>

                  <span className="flex shrink-0 items-center gap-1.5 text-xs capitalize text-base-content/70">
                    <span
                      className={`h-2 w-2 rounded-full ${priorityDot[assignment.priority]}`}
                      aria-hidden="true"
                    />
                    {assignment.priority}
                    <span className="sr-only"> priority</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function CardHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-base-300 py-1 pl-4 pr-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <button
        type="button"
        onClick={onAction}
        className="press min-h-11 rounded-xl px-3 text-sm font-medium text-primary transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {actionLabel}
      </button>
    </div>
  );
}

function SkeletonRows() {
  return (
    <ul aria-hidden="true" className="divide-y divide-base-300">
      {[0, 1].map((item) => (
        <li key={item} className="space-y-2 px-4 py-4">
          <div className="h-4 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
          <div className="h-3 w-1/3 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
        </li>
      ))}
    </ul>
  );
}
