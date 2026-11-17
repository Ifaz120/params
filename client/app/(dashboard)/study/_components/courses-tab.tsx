import { BookOpen, Plus, Trash2 } from "lucide-react";

import EmptyState from "@/components/ui/empty-state";

import {
  getCourseId,
  iconButton,
  primaryButton,
  secondaryButton,
  type Assignment,
  type Course,
} from "../_lib";

type CoursesTabProps = {
  loading: boolean;
  courses: Course[];
  assignments: Assignment[];
  onAdd: () => void;
  onEdit: (course: Course) => void;
  onDelete: (course: Course) => void;
};

export default function CoursesTab({
  loading,
  courses,
  assignments,
  onAdd,
  onEdit,
  onDelete,
}: CoursesTabProps) {
  const toDoFor = (courseId: string) =>
    assignments.filter(
      (a) => a.status === "pending" && getCourseId(a.courseId) === courseId
    ).length;

  return (
    <div className="space-y-5">
      <button type="button" onClick={onAdd} className={`${primaryButton} w-full lg:w-auto`}>
        <Plus size={18} aria-hidden="true" />
        Add course
      </button>

      <section
        aria-label="Courses"
        className="overflow-hidden rounded-2xl border border-base-300 bg-base-100"
      >
        <div className="flex items-baseline justify-between gap-3 border-b border-base-300 p-4">
          <h2 className="text-lg font-semibold">Your courses</h2>
          {!loading && (
            <p className="text-sm text-base-content/60">
              {courses.length} {courses.length === 1 ? "course" : "courses"}
            </p>
          )}
        </div>

        {loading ? (
          <ul aria-hidden="true" className="divide-y divide-base-300">
            {[0, 1, 2].map((item) => (
              <li key={item} className="flex items-center gap-3 px-4 py-4">
                <div className="h-11 w-11 shrink-0 animate-pulse motion-reduce:animate-none rounded-xl bg-base-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/2 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
                  <div className="h-3 w-1/3 animate-pulse motion-reduce:animate-none rounded bg-base-200" />
                </div>
              </li>
            ))}
          </ul>
        ) : courses.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={<BookOpen size={24} />}
              title="No courses yet"
              description="Add your courses so you can link assignments and classes to them."
              action={
                <button type="button" onClick={onAdd} className={secondaryButton}>
                  <Plus size={17} aria-hidden="true" />
                  Add course
                </button>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-base-300 lg:grid lg:grid-cols-2 lg:divide-y-0">
            {courses.map((course) => {
              const toDo = toDoFor(course._id);
              const meta = [
                course.code,
                course.credits !== undefined && course.credits !== null
                  ? `${course.credits} ${course.credits === 1 ? "credit" : "credits"}`
                  : "",
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <li
                  key={course._id}
                  className="flex items-start gap-1 px-2 py-1.5 lg:border-b lg:border-base-300"
                >
                  <button
                    type="button"
                    onClick={() => onEdit(course)}
                    aria-label={`Edit course: ${course.name}`}
                    className="flex min-w-0 flex-1 items-start gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-base-200/60 active:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                      aria-hidden="true"
                    >
                      <BookOpen size={20} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block font-medium [overflow-wrap:anywhere]">
                        {course.name}
                      </span>
                      {meta && (
                        <span className="mt-0.5 block text-sm text-base-content/70 [overflow-wrap:anywhere]">
                          {meta}
                        </span>
                      )}
                      {course.instructor && (
                        <span className="mt-0.5 block text-sm text-base-content/70 [overflow-wrap:anywhere]">
                          {course.instructor}
                        </span>
                      )}
                      {course.description && (
                        <span className="mt-1 line-clamp-2 block text-xs text-base-content/70 [overflow-wrap:anywhere]">
                          {course.description}
                        </span>
                      )}
                      {toDo > 0 && (
                        <span className="mt-2 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                          {toDo} to do
                        </span>
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(course)}
                    aria-label={`Delete course: ${course.name}`}
                    className={`${iconButton} mt-1 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400`}
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
