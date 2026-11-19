"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { RefreshCw } from "lucide-react";

import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import { useFormatters } from "@/hooks/useFormatters";

import ConfirmDialog from "@/components/ui/confirm-dialog";
import ErrorState from "@/components/ui/error-state";
import PageHeader from "@/components/ui/page-header";
import TourButton from "@/components/tour/TourButton";
import { usePageTour } from "@/hooks/usePageTour";
import SegmentedControl from "@/components/ui/segmented-control";

import AssignmentsTab from "./_components/assignments-tab";
import CoursesTab from "./_components/courses-tab";
import {
  AssignmentDialog,
  CourseDialog,
  EntryDialog,
} from "./_components/dialogs";
import OverviewTab from "./_components/overview-tab";
import RoutineTab from "./_components/routine-tab";
import {
  byUrgency,
  emptyAssignment,
  emptyCourse,
  emptyEntry,
  getCourseId,
  isOverdue,
  type ApiResult,
  type Assignment,
  type AssignmentForm,
  type Course,
  type CourseForm,
  type EntryForm,
  type RoutineEntry,
  type RoutineType,
  type ScheduleEntry,
  type Tab,
} from "./_lib";

const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Home" },
  { value: "assignments", label: "Assignments" },
  { value: "courses", label: "Courses" },
  { value: "routine", label: "Routine" },
];

export default function StudyPage() {
  // "Today" follows the saved timezone.
  const fmt = useFormatters();
  const today = fmt.todayKey();
  const todayWeekday = fmt.now().getDay();

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  // Skeletons only on the first load; a refresh keeps the content on screen.
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [academicEntries, setAcademicEntries] = useState<RoutineEntry[]>([]);
  const [personalEntries, setPersonalEntries] = useState<RoutineEntry[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [selectedDate, setSelectedDate] = useState(() => fmt.todayKey());
  const [effectiveEntries, setEffectiveEntries] = useState<ScheduleEntry[]>([]);
  const [scheduleSource, setScheduleSource] = useState<"weekly" | "override">("weekly");

  const [courseModal, setCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState<CourseForm>(emptyCourse);

  const [assignmentModal, setAssignmentModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [assignmentForm, setAssignmentForm] = useState<AssignmentForm>(emptyAssignment);

  const [entryModal, setEntryModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<RoutineEntry | null>(null);
  const [entryForm, setEntryForm] = useState<EntryForm>(emptyEntry);
  const [entryDay, setEntryDay] = useState(0);

  const [routineFilter, setRoutineFilter] = useState<RoutineType>("academic");

  const loadCourses = useCallback(async () => {
    const result = await apiRequest<ApiResult<{ courses: Course[] }>>("/study/courses");
    setCourses(result.courses || []);
  }, []);

  const loadRoutine = useCallback(async (type: RoutineType) => {
    const result = await apiRequest<ApiResult<{ routine: { entries: RoutineEntry[] } | null }>>(
      `/study/routines/${type}`
    );

    const entries = result.routine?.entries || [];

    if (type === "academic") setAcademicEntries(entries);
    else setPersonalEntries(entries);
  }, []);

  const loadAssignments = useCallback(async () => {
    const result = await apiRequest<ApiResult<{ assignments: Assignment[] }>>(
      "/assignments?category=academic"
    );
    setAssignments(result.assignments || []);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      await Promise.all([
        loadCourses(),
        loadRoutine("academic"),
        loadRoutine("personal"),
        loadAssignments(),
      ]);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load study data.");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [loadCourses, loadRoutine, loadAssignments]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadEffectiveSchedule = useCallback(async () => {
    try {
      const result = await apiRequest<
        ApiResult<{
          source: "weekly" | "override";
          entries: ScheduleEntry[];
        }>
      >(`/study/routines/${routineFilter}/schedule/${selectedDate}`);

      setEffectiveEntries(result.entries || []);
      setScheduleSource(result.source);
    } catch {
      setEffectiveEntries([]);
    }
  }, [routineFilter, selectedDate]);

  useEffect(() => {
    loadEffectiveSchedule();
  }, [loadEffectiveSchedule]);

  const askForConfirmation = (
    title: string,
    description: string,
    onConfirm: () => Promise<void>,
    confirmText = "Confirm"
  ) => setConfirmState({ title, description, onConfirm, confirmText });

  const runConfirmation = async () => {
    if (!confirmState || confirmLoading) return;
    setConfirmLoading(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch {
      // The handler already showed the error; keep the dialog open to retry.
    } finally {
      setConfirmLoading(false);
    }
  };

  const showSkeleton = loading && !hasLoaded;

  const currentRoutine = routineFilter === "academic" ? academicEntries : personalEntries;

  const stats = useMemo(() => {
    const done = assignments.filter((a) => a.status === "completed").length;
    return {
      total: assignments.length,
      done,
      pending: assignments.length - done,
      overdue: assignments.filter((a) => isOverdue(a, today)).length,
    };
  }, [assignments, today]);

  const upcomingAssignments = useMemo(
    () =>
      assignments
        // Overdue items come first: they are the most urgent.
        .filter((a) => a.status === "pending" && a.dueDate)
        .sort(byUrgency)
        .slice(0, 4),
    [assignments]
  );

  const todayClasses = useMemo(
    () =>
      academicEntries
        .filter((entry) => entry.dayOfWeek === todayWeekday)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [academicEntries, todayWeekday]
  );

  /* ---------- Courses ---------- */

  const openNewCourse = () => {
    setEditingCourse(null);
    setCourseForm(emptyCourse);
    setCourseModal(true);
  };

  const editCourse = (course: Course) => {
    setEditingCourse(course);
    setCourseForm({
      name: course.name,
      code: course.code || "",
      credits: course.credits?.toString() || "",
      instructor: course.instructor || "",
      description: course.description || "",
    });
    setCourseModal(true);
  };

  const saveCourse = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);

    const payload = {
      name: courseForm.name,
      code: courseForm.code,
      credits: courseForm.credits ? Number(courseForm.credits) : undefined,
      instructor: courseForm.instructor,
      description: courseForm.description,
    };

    try {
      if (editingCourse) {
        await apiRequest(`/study/courses/${editingCourse._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify.success("Course updated.");
      } else {
        await apiRequest("/study/courses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify.success("Course added.");
      }

      setCourseModal(false);
      setEditingCourse(null);
      setCourseForm(emptyCourse);
      await loadCourses();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save course.");
    } finally {
      setSaving(false);
    }
  };

  const deleteCourse = (course: Course) => {
    askForConfirmation(
      "Delete this course?",
      `Delete "${course.name}"? You can't undo this.`,
      async () => {
        try {
          await apiRequest(`/study/courses/${course._id}`, { method: "DELETE" });
          await Promise.all([loadCourses(), loadRoutine("academic"), loadRoutine("personal")]);
          notify.success("Course deleted.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not delete course.");
          throw err;
        }
      },
      "Delete course"
    );
  };

  /* ---------- Weekly routine ---------- */

  const saveRoutine = async (type: RoutineType, entries: RoutineEntry[]) => {
    await apiRequest(`/study/routines/${type}`, {
      method: "PUT",
      body: JSON.stringify({ entries }),
    });

    await loadRoutine(type);
  };

  const openNewEntry = (day: number) => {
    setEditingEntry(null);
    setEntryDay(day);
    setEntryForm({ ...emptyEntry, dayOfWeek: day });
    setEntryModal(true);
  };

  const openEditEntry = (entry: RoutineEntry) => {
    setEditingEntry(entry);
    setEntryDay(entry.dayOfWeek);
    setEntryForm({
      title: entry.title,
      courseId: getCourseId(entry.courseId),
      dayOfWeek: entry.dayOfWeek,
      startTime: entry.startTime || "",
      endTime: entry.endTime || "",
      notes: entry.notes || "",
    });
    setEntryModal(true);
  };

  const saveEntry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);

    const payload = {
      title: entryForm.title,
      courseId: entryForm.courseId || null,
      dayOfWeek: entryDay,
      startTime: entryForm.startTime,
      endTime: entryForm.endTime,
      notes: entryForm.notes,
    };

    try {
      if (editingEntry?._id) {
        await apiRequest(`/study/routines/${routineFilter}/entries/${editingEntry._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await saveRoutine(routineFilter, [...currentRoutine, payload]);
      }

      await loadRoutine(routineFilter);
      setEntryModal(false);
      notify.success("Entry saved.");
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save entry.");
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = (entry: RoutineEntry) => {
    if (!entry._id) return;
    askForConfirmation(
      "Delete this entry?",
      `Delete "${entry.title}" from your weekly routine? You can't undo this.`,
      async () => {
        try {
          await apiRequest(`/study/routines/${routineFilter}/entries/${entry._id}`, {
            method: "DELETE",
          });
          await loadRoutine(routineFilter);
          notify.success("Entry deleted.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not delete entry.");
          throw err;
        }
      },
      "Delete entry"
    );
  };

  /* ---------- One-date override ---------- */

  const saveDateOverride = async () => {
    const entries = effectiveEntries.map((entry) => ({
      title: entry.title,
      courseId: getCourseId(entry.courseId) || null,
      startTime: entry.startTime,
      endTime: entry.endTime,
      notes: entry.notes || "",
    }));

    try {
      await apiRequest(`/study/routines/${routineFilter}/overrides/${selectedDate}`, {
        method: "PUT",
        body: JSON.stringify({ entries }),
      });
      await loadEffectiveSchedule();
      notify.success("Changes saved for this date.");
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save changes.");
    }
  };

  const restoreWeeklySchedule = () => {
    askForConfirmation(
      "Go back to the weekly routine?",
      "The changes for this date will be removed and the weekly routine will apply again.",
      async () => {
        try {
          await apiRequest(`/study/routines/${routineFilter}/overrides/${selectedDate}`, {
            method: "DELETE",
          });
          await loadEffectiveSchedule();
          notify.success("Weekly routine restored for this date.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not restore routine.");
          throw err;
        }
      },
      "Restore weekly routine"
    );
  };

  const changeEffectiveEntry = (index: number, field: keyof ScheduleEntry, value: string) => {
    setEffectiveEntries((previous) =>
      previous.map((entry, i) => (i === index ? { ...entry, [field]: value } : entry))
    );
  };

  const addEffectiveEntry = () => {
    setEffectiveEntries((previous) => [
      ...previous,
      { title: "", startTime: "", endTime: "", notes: "" },
    ]);
  };

  const removeEffectiveEntry = (index: number) => {
    setEffectiveEntries((previous) => previous.filter((_, i) => i !== index));
  };

  const changeDate = (amount: number) => {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + amount);
    setSelectedDate(
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    );
  };

  /* ---------- Assignments ---------- */

  const openNewAssignment = () => {
    setEditingAssignment(null);
    setAssignmentForm(emptyAssignment);
    setAssignmentModal(true);
  };

  const editAssignment = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setAssignmentForm({
      title: assignment.title,
      description: assignment.description || "",
      courseId: getCourseId(assignment.courseId),
      dueDate: assignment.dueDate || "",
      priority: assignment.priority,
    });
    setAssignmentModal(true);
  };

  const saveAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);

    const payload = {
      ...assignmentForm,
      courseId: assignmentForm.courseId || null,
    };

    try {
      if (editingAssignment) {
        await apiRequest(`/assignments/${editingAssignment._id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        notify.success("Assignment updated.");
      } else {
        await apiRequest("/assignments?category=academic", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        notify.success("Assignment added.");
      }

      setAssignmentModal(false);
      setEditingAssignment(null);
      setAssignmentForm(emptyAssignment);
      await loadAssignments();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save assignment.");
    } finally {
      setSaving(false);
    }
  };

  const toggleAssignment = async (assignment: Assignment) => {
    const status = assignment.status === "completed" ? "pending" : "completed";

    try {
      await apiRequest(`/assignments/${assignment._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setAssignments((previous) =>
        previous.map((item) => (item._id === assignment._id ? { ...item, status } : item))
      );

      // Completing is the common case, so it gets an Undo; moving it back is the undo.
      if (status === "completed") {
        notify.success("Assignment done.", {
          label: "Undo",
          onClick: () => void toggleAssignment({ ...assignment, status }),
        });
      }
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not update assignment.");
    }
  };

  const deleteAssignment = (assignment: Assignment) => {
    askForConfirmation(
      "Delete this assignment?",
      `Delete "${assignment.title}"? You can't undo this.`,
      async () => {
        try {
          await apiRequest(`/assignments/${assignment._id}`, { method: "DELETE" });
          await loadAssignments();
          notify.success("Assignment deleted.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not delete assignment.");
          throw err;
        }
      },
      "Delete assignment"
    );
  };

  // Product tour: starts by itself on the first visit, once the data is in.
  const { start: startTour } = usePageTour(
    "study",
    !showSkeleton && !loadError
  );

  return (
    <div className="space-y-5 text-base-content">
      <PageHeader
        title="Study"
        actions={
          <>
            <TourButton tour="study" onStart={startTour} />
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              aria-label="Refresh study data"
              className="press flex h-11 w-11 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-base-content/70 transition-colors hover:text-base-content disabled:opacity-50"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
            </button>
          </>
        }
      />

      <div data-tour="study-tabs">
        <SegmentedControl
          label="Study sections"
          options={TABS}
          value={activeTab}
          onChange={setActiveTab}
          dense
        />
      </div>

      {loadError && !loading ? (
        <ErrorState
          title="Couldn't load your study data"
          description={loadError}
          onRetry={loadAll}
          retryText="Try again"
        />
      ) : (
        <>
          {activeTab === "overview" && (
            <OverviewTab
              loading={showSkeleton}
              pendingCount={stats.pending}
              doneCount={stats.done}
              totalCount={stats.total}
              overdueCount={stats.overdue}
              todayClasses={todayClasses}
              upcoming={upcomingAssignments}
              onAddAssignment={openNewAssignment}
              onOpenAssignments={() => setActiveTab("assignments")}
              onOpenRoutine={() => {
                setRoutineFilter("academic");
                setActiveTab("routine");
              }}
            />
          )}

          {activeTab === "assignments" && (
            <AssignmentsTab
              loading={showSkeleton}
              assignments={assignments}
              onAdd={openNewAssignment}
              onToggle={toggleAssignment}
              onEdit={editAssignment}
              onDelete={deleteAssignment}
            />
          )}

          {activeTab === "courses" && (
            <CoursesTab
              loading={showSkeleton}
              courses={courses}
              assignments={assignments}
              onAdd={openNewCourse}
              onEdit={editCourse}
              onDelete={deleteCourse}
            />
          )}

          {activeTab === "routine" && (
            <RoutineTab
              loading={showSkeleton}
              routineType={routineFilter}
              onRoutineTypeChange={setRoutineFilter}
              entries={currentRoutine}
              onAddEntry={openNewEntry}
              onEditEntry={openEditEntry}
              onDeleteEntry={deleteEntry}
              selectedDate={selectedDate}
              onSelectedDateChange={setSelectedDate}
              onShiftDate={changeDate}
              scheduleSource={scheduleSource}
              effectiveEntries={effectiveEntries}
              onChangeEffective={changeEffectiveEntry}
              onAddEffective={addEffectiveEntry}
              onRemoveEffective={removeEffectiveEntry}
              onSaveOverride={saveDateOverride}
              onRestoreWeekly={restoreWeeklySchedule}
            />
          )}
        </>
      )}

      <CourseDialog
        open={courseModal}
        onOpenChange={setCourseModal}
        editing={!!editingCourse}
        saving={saving}
        onSubmit={saveCourse}
        form={courseForm}
        setForm={setCourseForm}
      />

      <AssignmentDialog
        open={assignmentModal}
        onOpenChange={setAssignmentModal}
        editing={!!editingAssignment}
        saving={saving}
        onSubmit={saveAssignment}
        form={assignmentForm}
        setForm={setAssignmentForm}
        courses={courses}
      />

      <EntryDialog
        open={entryModal}
        onOpenChange={setEntryModal}
        editing={!!editingEntry}
        saving={saving}
        onSubmit={saveEntry}
        form={entryForm}
        setForm={setEntryForm}
        day={entryDay}
        setDay={setEntryDay}
        courses={courses}
      />

      <ConfirmDialog
        open={!!confirmState}
        onOpenChange={(open) => {
          if (!open && !confirmLoading) setConfirmState(null);
        }}
        title={confirmState?.title || "Are you sure?"}
        description={confirmState?.description || ""}
        confirmText={confirmState?.confirmText || "Confirm"}
        cancelText="Keep it"
        onConfirm={runConfirmation}
        isLoading={confirmLoading}
        variant="danger"
      />
    </div>
  );
}
