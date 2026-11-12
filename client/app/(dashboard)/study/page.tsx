
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  ClipboardList,
  GraduationCap,
  Plus,
  Trash2,
  Pencil,
  Check,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { notify } from "@/lib/notifications";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import FormField from "@/components/ui/form-field";
import SubmitButton from "@/components/ui/submit-button";
import LoadingState from "@/components/ui/loading-state";
import EmptyStateComponent from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";

type Tab = "overview" | "courses" | "academic" | "personal" | "assignments";
type RoutineType = "academic" | "personal";

type Course = {
  _id: string;
  name: string;
  code?: string;
  credits?: number;
  instructor?: string;
  description?: string;
};

type RoutineEntry = {
  _id?: string;
  title: string;
  courseId?: Course | string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  notes?: string;
};

type ScheduleEntry = {
  _id?: string;
  title: string;
  courseId?: Course | string | null;
  startTime: string;
  endTime: string;
  notes?: string;
};

type Assignment = {
  _id: string;
  title: string;
  description?: string;
  courseId?: Course | string | null;
  dueDate?: string;
  priority: "low" | "medium" | "high";
  status: "pending" | "completed";
};

type ApiResult<T> = {
  success: boolean;
  message?: string;
} & T;

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const TABS: { id: Tab; label: string; icon: typeof BookOpen }[] = [
  { id: "overview", label: "Overview", icon: GraduationCap },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "academic", label: "Academic", icon: CalendarDays },
  { id: "personal", label: "Personal", icon: Clock3 },
  { id: "assignments", label: "Assignments", icon: ClipboardList },
];

const todayKey = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (date: string) => {
  if (!date) return "No due date";
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getCourseName = (courseId?: Course | string | null) => {
  if (!courseId) return "";
  return typeof courseId === "string" ? "" : courseId.name;
};

const emptyCourse = {
  name: "",
  code: "",
  credits: "",
  instructor: "",
  description: "",
};

type AssignmentPriority = "low" | "medium" | "high";

const emptyAssignment = {
  title: "",
  description: "",
  courseId: "",
  dueDate: "",
  priority: "medium" as AssignmentPriority,
};

const emptyEntry = {
  title: "",
  courseId: "",
  dayOfWeek: 0,
  startTime: "",
  endTime: "",
  notes: "",
};

export default function StudyPage() {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [academicEntries, setAcademicEntries] = useState<RoutineEntry[]>([]);
  const [personalEntries, setPersonalEntries] = useState<RoutineEntry[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [effectiveEntries, setEffectiveEntries] = useState<ScheduleEntry[]>([]);
  const [scheduleSource, setScheduleSource] = useState<"weekly" | "override">("weekly");

  const [courseModal, setCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseForm, setCourseForm] = useState(emptyCourse);

  const [assignmentModal, setAssignmentModal] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [assignmentForm, setAssignmentForm] = useState(emptyAssignment);

  const [entryModal, setEntryModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<RoutineEntry | null>(null);
  const [entryForm, setEntryForm] = useState(emptyEntry);
  const [entryDay, setEntryDay] = useState(0);

  const [assignmentFilter, setAssignmentFilter] = useState("all");
  const [routineFilter, setRoutineFilter] = useState<RoutineType>("academic");

  const loadCourses = useCallback(async () => {
    const result = await apiRequest<ApiResult<{ courses: Course[] }>>(
      "/study/courses"
    );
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
    setError("");

    try {
      await Promise.all([
        loadCourses(),
        loadRoutine("academic"),
        loadRoutine("personal"),
        loadAssignments(),
      ]);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Failed to load study data.");
    } finally {
      setLoading(false);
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

  const showNotice = (message: string) => notify.success(message);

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
    } finally {
      setConfirmLoading(false);
    }
  };

  const currentRoutine =
    routineFilter === "academic" ? academicEntries : personalEntries;

  const pendingAssignments = assignments.filter(
    (assignment) => assignment.status === "pending"
  );

  const completedAssignments = assignments.filter(
    (assignment) => assignment.status === "completed"
  );

  const upcomingAssignments = useMemo(
    () =>
      pendingAssignments
        .filter((assignment) => assignment.dueDate && assignment.dueDate >= todayKey())
        .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
        .slice(0, 4),
    [pendingAssignments]
  );

  const saveCourse = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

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
        showNotice("Course updated.");
      } else {
        await apiRequest("/study/courses", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showNotice("Course added.");
      }

      setCourseModal(false);
      setEditingCourse(null);
      setCourseForm(emptyCourse);
      await loadCourses();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save course.");
    }
  };

  const deleteCourse = async (id: string) => {
    askForConfirmation(
      "Delete course?",
      "This will remove the course from your workspace. Continue?",
      async () => {
        try {
          await apiRequest(`/study/courses/${id}`, { method: "DELETE" });
          await Promise.all([loadCourses(), loadRoutine("academic"), loadRoutine("personal")]);
          showNotice("Course deleted.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not delete course.");
          throw err;
        }
      },
      "Delete course"
    );
  };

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
      courseId:
        typeof entry.courseId === "string"
          ? entry.courseId
          : entry.courseId?._id || "",
      dayOfWeek: entry.dayOfWeek,
      startTime: entry.startTime || "",
      endTime: entry.endTime || "",
      notes: entry.notes || "",
    });
    setEntryModal(true);
  };

  const saveEntry = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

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
        await apiRequest(
          `/study/routines/${routineFilter}/entries/${editingEntry._id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
      } else {
        await saveRoutine(routineFilter, [...currentRoutine, payload]);
      }

      await loadRoutine(routineFilter);
      setEntryModal(false);
      showNotice("Routine entry saved.");
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save routine entry.");
    }
  };

  const deleteEntry = async (entry: RoutineEntry) => {
    if (!entry._id) return;
    askForConfirmation(
      "Delete routine entry?",
      "This entry will be removed from the selected weekly routine.",
      async () => {
        try {
          await apiRequest(
            `/study/routines/${routineFilter}/entries/${entry._id}`,
            { method: "DELETE" }
          );
          await loadRoutine(routineFilter);
          showNotice("Routine entry deleted.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not delete entry.");
          throw err;
        }
      },
      "Delete entry"
    );
  };

  const saveAssignment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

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
        showNotice("Assignment updated.");
      } else {
        await apiRequest("/assignments?category=academic", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showNotice("Assignment created.");
      }

      setAssignmentModal(false);
      setEditingAssignment(null);
      setAssignmentForm(emptyAssignment);
      await loadAssignments();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save assignment.");
    }
  };

  const toggleAssignment = async (assignment: Assignment) => {
    try {
      await apiRequest(`/assignments/${assignment._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: assignment.status === "completed" ? "pending" : "completed",
        }),
      });
      await loadAssignments();
      showNotice("Assignment status updated.");
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not update assignment.");
    }
  };

  const deleteAssignment = async (id: string) => {
    askForConfirmation(
      "Delete assignment?",
      "This assignment will be permanently removed from your study workspace.",
      async () => {
        try {
          await apiRequest(`/assignments/${id}`, { method: "DELETE" });
          await loadAssignments();
          showNotice("Assignment deleted.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not delete assignment.");
          throw err;
        }
      },
      "Delete assignment"
    );
  };

  const saveDateOverride = async () => {
    const entries = effectiveEntries.map((entry) => ({
      title: entry.title,
      courseId:
        typeof entry.courseId === "string"
          ? entry.courseId || null
          : entry.courseId?._id || null,
      startTime: entry.startTime,
      endTime: entry.endTime,
      notes: entry.notes || "",
    }));

    try {
      await apiRequest(
        `/study/routines/${routineFilter}/overrides/${selectedDate}`,
        {
          method: "PUT",
          body: JSON.stringify({ entries }),
        }
      );
      await loadEffectiveSchedule();
      showNotice("Date override saved.");
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save override.");
    }
  };

  const restoreWeeklySchedule = async () => {
    askForConfirmation(
      "Restore weekly schedule?",
      "The date-specific override will be removed and the weekly routine will apply again.",
      async () => {
        try {
          await apiRequest(
            `/study/routines/${routineFilter}/overrides/${selectedDate}`,
            { method: "DELETE" }
          );
          await loadEffectiveSchedule();
          showNotice("Weekly routine restored for this date.");
        } catch (err) {
          notify.error(err instanceof Error ? err.message : "Could not restore routine.");
          throw err;
        }
      },
      "Restore schedule"
    );
  };

  const changeEffectiveEntry = (
    index: number,
    field: keyof ScheduleEntry,
    value: string
  ) => {
    setEffectiveEntries((previous) =>
      previous.map((entry, i) =>
        i === index ? { ...entry, [field]: value } : entry
      )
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

  const editAssignment = (assignment: Assignment) => {
    setEditingAssignment(assignment);
    setAssignmentForm({
      title: assignment.title,
      description: assignment.description || "",
      courseId:
        typeof assignment.courseId === "string"
          ? assignment.courseId
          : assignment.courseId?._id || "",
      dueDate: assignment.dueDate || "",
      priority: assignment.priority,
    });
    setAssignmentModal(true);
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

  const openNewAssignment = () => {
    setEditingAssignment(null);
    setAssignmentForm(emptyAssignment);
    setAssignmentModal(true);
  };

  const openNewCourse = () => {
    setEditingCourse(null);
    setCourseForm(emptyCourse);
    setCourseModal(true);
  };

  const changeDate = (amount: number) => {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + amount);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    setSelectedDate(`${year}-${month}-${day}`);
  };

  const filteredAssignments = assignments.filter((assignment) => {
    if (assignmentFilter === "pending") return assignment.status === "pending";
    if (assignmentFilter === "completed") return assignment.status === "completed";
    if (assignmentFilter === "high") return assignment.priority === "high";
    return true;
  });

  const cardClass =
    "rounded-2xl border border-base-300 bg-base-100 p-5";
  const inputClass =
    "w-full rounded-xl border border-base-300 bg-base-200 px-4 py-3 text-sm text-base-content outline-none transition placeholder:text-base-content/50 focus:border-violet-500";
  const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50";
  const secondaryButton =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-sm text-base-content/70 transition hover:bg-base-300 disabled:cursor-not-allowed disabled:opacity-50";

  const pageTitle = TABS.find((tab) => tab.id === activeTab)?.label;

  return (
    <div className="min-h-screen bg-base-200 px-4 py-6 text-base-content sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-primary">
            <GraduationCap size={17} />
            <span>YOUR LEARNING SPACE</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Study workspace
          </h1>
          <p className="mt-1 text-sm text-base-content/60">
            Organize your courses, routines and deadlines.
          </p>
        </div>

        <button
          onClick={loadAll}
          className={secondaryButton}
          disabled={loading}
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Notifications */}
      

      {/* Navigation */}
      <div className="flex gap-2 overflow-x-auto border-b border-base-300 pb-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm transition ${
              activeTab === id
                ? "bg-violet-600/10 text-primary ring-1 ring-violet-500/20"
                : "text-base-content/60 hover:bg-base-200 hover:text-base-content"
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading your study workspace..." />
      ) : error ? (
        <ErrorState
          title="Couldn't load your study workspace"
          description={error}
          onRetry={loadAll}
          retryText="Try again"
        />
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: "Total courses",
                    value: courses.length,
                    icon: BookOpen,
                    color: "text-primary",
                  },
                  {
                    label: "Pending assignments",
                    value: pendingAssignments.length,
                    icon: ClipboardList,
                    color: "text-warning",
                  },
                  {
                    label: "Completed assignments",
                    value: completedAssignments.length,
                    icon: Check,
                    color: "text-success",
                  },
                  {
                    label: "Academic classes",
                    value: academicEntries.length,
                    icon: CalendarDays,
                    color: "text-info",
                  },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className={cardClass}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-base-content/60">{label}</span>
                      <Icon size={18} className={color} />
                    </div>
                    <p className="mt-4 text-3xl font-semibold">{value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-5 xl:grid-cols-2">
                <section className={cardClass}>
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="font-semibold">Upcoming deadlines</h2>
                      <p className="mt-1 text-xs text-base-content/60">
                        Your next pending assignments
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab("assignments")}
                      className="text-xs text-primary hover:text-primary"
                    >
                      View all
                    </button>
                  </div>

                  {upcomingAssignments.length === 0 ? (
                    <EmptyStateComponent title="No upcoming deadlines." />
                  ) : (
                    <div className="space-y-3">
                      {upcomingAssignments.map((assignment) => (
                        <div
                          key={assignment._id}
                          className="flex items-center justify-between gap-3 rounded-xl bg-base-200 p-3.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                              {assignment.title}
                            </p>
                            <p className="mt-1 text-xs text-base-content/60">
                              {formatDate(assignment.dueDate || "")}
                            </p>
                          </div>
                          <PriorityBadge priority={assignment.priority} />
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className={cardClass}>
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="font-semibold">Today&apos;s schedule</h2>
                      <p className="mt-1 text-xs text-base-content/60">
                        Your academic timetable
                      </p>
                    </div>
                    <button
                      onClick={() => setActiveTab("academic")}
                      className="text-xs text-primary hover:text-primary"
                    >
                      View routine
                    </button>
                  </div>

                  {academicEntries
                    .filter((entry) => entry.dayOfWeek === new Date().getDay())
                    .length === 0 ? (
                    <EmptyStateComponent title="You haven't added any courses yet." />
                  ) : (
                    <div className="space-y-3">
                      {academicEntries
                        .filter((entry) => entry.dayOfWeek === new Date().getDay())
                        .sort((a, b) => a.startTime.localeCompare(b.startTime))
                        .map((entry, index) => (
                          <div
                            key={entry._id || index}
                            className="flex gap-3 rounded-xl bg-base-200 p-3.5"
                          >
                            <div className="w-24 shrink-0 text-xs text-primary">
                              {entry.startTime || "Anytime"}
                              {entry.endTime && ` – ${entry.endTime}`}
                            </div>
                            <div>
                              <p className="text-sm font-medium">{entry.title}</p>
                              {entry.notes && (
                                <p className="mt-1 text-xs text-base-content/60">
                                  {entry.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  onClick={openNewCourse}
                  className="flex items-center justify-between rounded-2xl border border-violet-500/20 bg-violet-500/[0.07] p-5 text-left transition hover:bg-violet-500/[0.12]"
                >
                  <div>
                    <p className="font-medium">Add a course</p>
                    <p className="mt-1 text-xs text-base-content/60">
                      Create a new course in your workspace
                    </p>
                  </div>
                  <Plus className="text-primary" />
                </button>

                <button
                  onClick={openNewAssignment}
                  className="flex items-center justify-between rounded-2xl border border-base-300 bg-base-100 p-5 text-left transition hover:bg-base-200"
                >
                  <div>
                    <p className="font-medium">Add an assignment</p>
                    <p className="mt-1 text-xs text-base-content/60">
                      Keep track of your upcoming work
                    </p>
                  </div>
                  <Plus className="text-primary" />
                </button>
              </div>
            </div>
          )}

          {/* COURSES */}
          {activeTab === "courses" && (
            <div className="space-y-5">
              <SectionHeader
                title="Your courses"
                subtitle={`${courses.length} course${courses.length === 1 ? "" : "s"} in your workspace`}
                action={
                  <button onClick={openNewCourse} className={buttonClass}>
                    <Plus size={16} /> Add course
                  </button>
                }
              />

              {courses.length === 0 ? (
                <EmptyStateComponent title="Nothing scheduled" />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {courses.map((course) => (
                    <div key={course._id} className={cardClass}>
                      <div className="mb-4 flex items-start justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 text-primary">
                          <BookOpen size={20} />
                        </div>
                        <div className="flex gap-1">
                          <IconButton
                            label="Edit course"
                            onClick={() => editCourse(course)}
                          >
                            <Pencil size={15} />
                          </IconButton>
                          <IconButton
                            label="Delete course"
                            onClick={() => deleteCourse(course._id)}
                          >
                            <Trash2 size={15} />
                          </IconButton>
                        </div>
                      </div>

                      <h3 className="font-semibold">{course.name}</h3>
                      <p className="mt-1 text-xs text-primary">
                        {course.code || "No course code"}
                      </p>

                      <div className="mt-5 space-y-2 border-t border-base-300 pt-4 text-xs text-base-content/60">
                        {course.credits !== undefined && (
                          <p>{course.credits} credits</p>
                        )}
                        {course.instructor && <p>{course.instructor}</p>}
                        {course.description && (
                          <p className="line-clamp-2">{course.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ACADEMIC / PERSONAL ROUTINE */}
          {(activeTab === "academic" || activeTab === "personal") && (
            <div className="space-y-6">
              <SectionHeader
                title={activeTab === "academic" ? "Academic routine" : "Personal routine"}
                subtitle="Manage your recurring weekly schedule."
                action={
                  <button
                    onClick={() => {
                      setRoutineFilter(activeTab);
                      openNewEntry(0);
                    }}
                    className={buttonClass}
                  >
                    <Plus size={16} /> Add entry
                  </button>
                }
              />

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setRoutineFilter("academic")}
                  className={`rounded-xl px-4 py-2 text-sm ${
                    routineFilter === "academic"
                      ? "bg-violet-600 text-white"
                      : "bg-base-200 text-base-content/70"
                  }`}
                >
                  Academic
                </button>
                <button
                  onClick={() => setRoutineFilter("personal")}
                  className={`rounded-xl px-4 py-2 text-sm ${
                    routineFilter === "personal"
                      ? "bg-violet-600 text-white"
                      : "bg-base-200 text-base-content/70"
                  }`}
                >
                  Personal
                </button>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {DAYS.map((day, index) => {
                  const dayEntries = currentRoutine
                    .filter((entry) => entry.dayOfWeek === index)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));

                  return (
                    <div key={day} className={cardClass}>
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-medium">{day}</h3>
                        <button
                          onClick={() => openNewEntry(index)}
                          className="rounded-lg p-1.5 text-base-content/60 hover:bg-base-300 hover:text-primary"
                          aria-label={`Add entry on ${day}`}
                        >
                          <Plus size={17} />
                        </button>
                      </div>

                      {dayEntries.length === 0 ? (
                        <p className="py-5 text-center text-xs text-base-content/60">
                          Nothing scheduled
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {dayEntries.map((entry, entryIndex) => (
                            <div
                              key={entry._id || entryIndex}
                              className="rounded-xl border border-base-300 bg-base-200 p-3"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-sm font-medium">{entry.title}</p>
                                  <p className="mt-1 text-xs text-primary">
                                    {entry.startTime || "Anytime"}
                                    {entry.endTime && ` – ${entry.endTime}`}
                                  </p>
                                  {entry.notes && (
                                    <p className="mt-1 text-xs text-base-content/60">
                                      {entry.notes}
                                    </p>
                                  )}
                                </div>
                                <div className="flex shrink-0 gap-1">
                                  <IconButton
                                    label="Edit entry"
                                    onClick={() => openEditEntry(entry)}
                                  >
                                    <Pencil size={13} />
                                  </IconButton>
                                  <IconButton
                                    label="Delete entry"
                                    onClick={() => deleteEntry(entry)}
                                  >
                                    <Trash2 size={13} />
                                  </IconButton>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Date-specific schedule */}
              <section className={cardClass}>
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-semibold">Customize a specific date</h2>
                    <p className="mt-1 text-xs text-base-content/60">
                      An override replaces the weekly routine for this date only.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => changeDate(-1)}
                      className={secondaryButton}
                      aria-label="Previous day"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(event) => setSelectedDate(event.target.value)}
                      className={inputClass + " max-w-44"}
                    />
                    <button
                      onClick={() => changeDate(1)}
                      className={secondaryButton}
                      aria-label="Next day"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs ${
                      scheduleSource === "override"
                        ? "bg-amber-500/10 text-warning"
                        : "bg-emerald-500/10 text-success"
                    }`}
                  >
                    {scheduleSource === "override"
                      ? "Date override"
                      : "Weekly schedule"}
                  </span>
                  <span className="text-xs text-base-content/60">
                    {formatDate(selectedDate)}
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  {effectiveEntries.map((entry, index) => (
                    <div
                      key={index}
                      className="grid gap-3 rounded-xl border border-base-300 bg-base-200 p-3 sm:grid-cols-[1fr_120px_120px_auto]"
                    >
                      <input
                        value={entry.title}
                        onChange={(event) =>
                          changeEffectiveEntry(index, "title", event.target.value)
                        }
                        placeholder="Entry title"
                        className={inputClass}
                      />
                      <input
                        type="time"
                        value={entry.startTime || ""}
                        onChange={(event) =>
                          changeEffectiveEntry(index, "startTime", event.target.value)
                        }
                        className={inputClass}
                      />
                      <input
                        type="time"
                        value={entry.endTime || ""}
                        onChange={(event) =>
                          changeEffectiveEntry(index, "endTime", event.target.value)
                        }
                        className={inputClass}
                      />
                      <button
                        onClick={() => removeEffectiveEntry(index)}
                        className="rounded-xl px-3 text-base-content/60 hover:bg-red-500/10 hover:text-error"
                        aria-label="Remove entry"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}

                  <div className="flex flex-wrap gap-2">
                    <button onClick={addEffectiveEntry} className={secondaryButton}>
                      <Plus size={15} /> Add entry
                    </button>
                    <button onClick={saveDateOverride} className={buttonClass}>
                      Save date override
                    </button>
                    {scheduleSource === "override" && (
                      <button
                        onClick={restoreWeeklySchedule}
                        className={secondaryButton}
                      >
                        Restore weekly schedule
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-base-content/60">
                    Saving an empty list creates an empty schedule for this date.
                    Use Restore weekly schedule to remove the override.
                  </p>
                </div>
              </section>
            </div>
          )}

          {/* ASSIGNMENTS */}
          {activeTab === "assignments" && (
            <div className="space-y-5">
              <SectionHeader
                title="Assignments & deadlines"
                subtitle="Keep track of your academic work."
                action={
                  <button onClick={openNewAssignment} className={buttonClass}>
                    <Plus size={16} /> Add assignment
                  </button>
                }
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <div className={cardClass}>
                  <p className="text-xs text-base-content/60">Total</p>
                  <p className="mt-2 text-2xl font-semibold">{assignments.length}</p>
                </div>
                <div className={cardClass}>
                  <p className="text-xs text-base-content/60">Pending</p>
                  <p className="mt-2 text-2xl font-semibold text-warning">
                    {pendingAssignments.length}
                  </p>
                </div>
                <div className={cardClass}>
                  <p className="text-xs text-base-content/60">Completed</p>
                  <p className="mt-2 text-2xl font-semibold text-success">
                    {completedAssignments.length}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  ["all", "All"],
                  ["pending", "Pending"],
                  ["completed", "Completed"],
                  ["high", "High priority"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    onClick={() => setAssignmentFilter(value)}
                    className={`rounded-xl px-4 py-2 text-xs transition ${
                      assignmentFilter === value
                        ? "bg-violet-600 text-white"
                        : "bg-base-200 text-base-content/70 hover:bg-base-300"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {filteredAssignments.length === 0 ? (
                <EmptyStateComponent title="No assignments found for this filter." />
              ) : (
                <div className="space-y-3">
                  {filteredAssignments.map((assignment) => (
                    <div
                      key={assignment._id}
                      className={`${cardClass} flex flex-col justify-between gap-4 sm:flex-row sm:items-center`}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          onClick={() => toggleAssignment(assignment)}
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                            assignment.status === "completed"
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-base-300 text-transparent hover:border-violet-400"
                          }`}
                          aria-label="Toggle completion"
                        >
                          <Check size={14} />
                        </button>

                        <div className="min-w-0">
                          <p
                            className={`font-medium ${
                              assignment.status === "completed"
                                ? "text-base-content/60 line-through"
                                : ""
                            }`}
                          >
                            {assignment.title}
                          </p>
                          {assignment.description && (
                            <p className="mt-1 text-xs text-base-content/60">
                              {assignment.description}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-base-content/60">
                            <span>{formatDate(assignment.dueDate || "")}</span>
                            {getCourseName(assignment.courseId) && (
                              <>
                                <span>·</span>
                                <span>{getCourseName(assignment.courseId)}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <PriorityBadge priority={assignment.priority} />
                        <IconButton
                          label="Edit assignment"
                          onClick={() => editAssignment(assignment)}
                        >
                          <Pencil size={15} />
                        </IconButton>
                        <IconButton
                          label="Delete assignment"
                          onClick={() => deleteAssignment(assignment._id)}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* COURSE MODAL */}
      <Dialog open={courseModal} onOpenChange={setCourseModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-base-300 bg-base-100 text-base-content sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingCourse ? "Edit course" : "Add a course"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveCourse} className="space-y-4">
            <FormField label="Course name *">
              <input
                required
                value={courseForm.name}
                onChange={(event) =>
                  setCourseForm({ ...courseForm, name: event.target.value })
                }
                placeholder="e.g. Data Structures"
                className={inputClass}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Course code">
                <input
                  value={courseForm.code}
                  onChange={(event) =>
                    setCourseForm({ ...courseForm, code: event.target.value })
                  }
                  placeholder="CSE-2201"
                  className={inputClass}
                />
              </FormField>
              <FormField label="Credits">
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={courseForm.credits}
                  onChange={(event) =>
                    setCourseForm({ ...courseForm, credits: event.target.value })
                  }
                  placeholder="3"
                  className={inputClass}
                />
              </FormField>
            </div>

            <FormField label="Instructor">
              <input
                value={courseForm.instructor}
                onChange={(event) =>
                  setCourseForm({ ...courseForm, instructor: event.target.value })
                }
                placeholder="Instructor name"
                className={inputClass}
              />
            </FormField>

            <FormField label="Description">
              <textarea
                value={courseForm.description}
                onChange={(event) =>
                  setCourseForm({ ...courseForm, description: event.target.value })
                }
                placeholder="Optional notes about this course"
                rows={3}
                className={inputClass}
              />
            </FormField>

            <ModalActions
              onCancel={() => setCourseModal(false)}
              submitLabel={editingCourse ? "Save changes" : "Create course"}
            />
          </form>
        </DialogContent>
      </Dialog>

      {/* ASSIGNMENT MODAL */}
      <Dialog open={assignmentModal} onOpenChange={setAssignmentModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-base-300 bg-base-100 text-base-content sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingAssignment ? "Edit assignment" : "New assignment"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveAssignment} className="space-y-4">
            <FormField label="Assignment title *">
              <input
                required
                value={assignmentForm.title}
                onChange={(event) =>
                  setAssignmentForm({ ...assignmentForm, title: event.target.value })
                }
                placeholder="e.g. Linked list assignment"
                className={inputClass}
              />
            </FormField>

            <FormField label="Course">
              <select
                value={assignmentForm.courseId}
                onChange={(event) =>
                  setAssignmentForm({ ...assignmentForm, courseId: event.target.value })
                }
                className={inputClass}
              >
                <option value="">No course</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Description">
              <textarea
                value={assignmentForm.description}
                onChange={(event) =>
                  setAssignmentForm({
                    ...assignmentForm,
                    description: event.target.value,
                  })
                }
                rows={3}
                placeholder="What needs to be done?"
                className={inputClass}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Due date">
                <input
                  type="date"
                  value={assignmentForm.dueDate}
                  onChange={(event) =>
                    setAssignmentForm({ ...assignmentForm, dueDate: event.target.value })
                  }
                  className={inputClass}
                />
              </FormField>

              <FormField label="Priority">
                <select
                  value={assignmentForm.priority}
                  onChange={(event) =>
                    setAssignmentForm({
                      ...assignmentForm,
                      priority: event.target.value as "low" | "medium" | "high",
                    })
                  }
                  className={inputClass}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </FormField>
            </div>

            <ModalActions
              onCancel={() => setAssignmentModal(false)}
              submitLabel={editingAssignment ? "Save changes" : "Create assignment"}
            />
          </form>
        </DialogContent>
      </Dialog>

      {/* ROUTINE ENTRY MODAL */}
      <Dialog open={entryModal} onOpenChange={setEntryModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-base-300 bg-base-100 text-base-content sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingEntry ? "Edit routine entry" : "Add routine entry"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveEntry} className="space-y-4">
            <FormField label="Title *">
              <input
                required
                value={entryForm.title}
                onChange={(event) =>
                  setEntryForm({ ...entryForm, title: event.target.value })
                }
                placeholder="e.g. Mathematics"
                className={inputClass}
              />
            </FormField>

            <FormField label="Course (optional)">
              <select
                value={entryForm.courseId}
                onChange={(event) =>
                  setEntryForm({ ...entryForm, courseId: event.target.value })
                }
                className={inputClass}
              >
                <option value="">No course</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Day">
              <select
                value={entryDay}
                onChange={(event) => setEntryDay(Number(event.target.value))}
                className={inputClass}
              >
                {DAYS.map((day, index) => (
                  <option key={day} value={index}>
                    {day}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Start time">
                <input
                  type="time"
                  value={entryForm.startTime}
                  onChange={(event) =>
                    setEntryForm({ ...entryForm, startTime: event.target.value })
                  }
                  className={inputClass}
                />
              </FormField>
              <FormField label="End time">
                <input
                  type="time"
                  value={entryForm.endTime}
                  onChange={(event) =>
                    setEntryForm({ ...entryForm, endTime: event.target.value })
                  }
                  className={inputClass}
                />
              </FormField>
            </div>

            <FormField label="Notes">
              <textarea
                value={entryForm.notes}
                onChange={(event) =>
                  setEntryForm({ ...entryForm, notes: event.target.value })
                }
                rows={2}
                className={inputClass}
                placeholder="Optional notes"
              />
            </FormField>

            <ModalActions
              onCancel={() => setEntryModal(false)}
              submitLabel={editingEntry ? "Save changes" : "Add to routine"}
            />
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmState}
        onOpenChange={(open) => {
          if (!open && !confirmLoading) setConfirmState(null);
        }}
        title={confirmState?.title || "Are you sure?"}
        description={confirmState?.description || ""}
        confirmText={confirmState?.confirmText || "Confirm"}
        onConfirm={runConfirmation}
        isLoading={confirmLoading}
        variant="danger"
      />
      </div>
    </div>
  );
}

/* Small reusable UI components */

function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-xs text-base-content/60">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    low: "bg-blue-500/10 text-info",
    medium: "bg-amber-500/10 text-warning",
    high: "bg-red-500/10 text-error",
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-[11px] capitalize ${styles[priority] || styles.medium}`}>
      {priority}
    </span>
  );
}

function IconButton({
  children,
  onClick,
  label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="rounded-lg p-2 text-base-content/60 transition hover:bg-base-300 hover:text-base-content"
    >
      {children}
    </button>
  );
}

function ModalActions({
  onCancel,
  submitLabel,
}: {
  onCancel: () => void;
  submitLabel: string;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-base-300 pt-4">
      <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2.5 text-sm text-base-content/70 hover:bg-base-200">
        Cancel
      </button>
      <SubmitButton>{submitLabel}</SubmitButton>
    </div>
  );
}
