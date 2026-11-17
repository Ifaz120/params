"use client";

import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { skipKeyboardFocusOnTouch } from "@/components/ui/dialog-focus";
import { inputClasses } from "@/components/ui/field-styles";
import FormField from "@/components/ui/form-field";
import SegmentedControl from "@/components/ui/segmented-control";
import SubmitButton from "@/components/ui/submit-button";

import {
  DAYS,
  priorityActive,
  priorityOptions,
  type AssignmentForm,
  type Course,
  type CourseForm,
  type EntryForm,
} from "../_lib";

type DialogShellProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel: string;
  saving: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
};

function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel,
  saving,
  onSubmit,
  children,
}: DialogShellProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-w-md" onOpenAutoFocus={skipKeyboardFocusOnTouch}>
        <DialogHeader>
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-5">
          {children}

          <DialogFooter className="mt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="press min-h-12 rounded-xl border border-base-300 px-5 text-sm font-medium text-base-content/80 transition-colors hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <SubmitButton isLoading={saving} loadingText="Saving…" className="min-h-12 flex-1">
              {submitLabel}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type Common = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: boolean;
  saving: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function CourseDialog({
  form,
  setForm,
  editing,
  ...rest
}: Common & { form: CourseForm; setForm: Dispatch<SetStateAction<CourseForm>> }) {
  return (
    <FormDialog
      {...rest}
      title={editing ? "Edit course" : "Add course"}
      description={editing ? "Change the details of this course." : "Add a course you are taking."}
      submitLabel={editing ? "Save changes" : "Save course"}
    >
      <FormField label="Course name" htmlFor="course-name" required>
        <input
          id="course-name"
          required
          maxLength={100}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Data Structures"
          className={inputClasses}
        />
      </FormField>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Course code" htmlFor="course-code">
          <input
            id="course-code"
            maxLength={30}
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="CSE-2201"
            className={inputClasses}
          />
        </FormField>
        <FormField label="Credits" htmlFor="course-credits">
          <input
            id="course-credits"
            type="number"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.5"
            value={form.credits}
            onChange={(e) => setForm({ ...form, credits: e.target.value })}
            placeholder="3"
            className={inputClasses}
          />
        </FormField>
      </div>

      <FormField label="Instructor" htmlFor="course-instructor" hint="Optional">
        <input
          id="course-instructor"
          maxLength={100}
          value={form.instructor}
          onChange={(e) => setForm({ ...form, instructor: e.target.value })}
          placeholder="Instructor name"
          className={inputClasses}
        />
      </FormField>

      <FormField label="Notes" htmlFor="course-description" hint="Optional">
        <textarea
          id="course-description"
          rows={3}
          maxLength={2000}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Anything worth remembering about this course"
          className={`${inputClasses} resize-none`}
        />
      </FormField>
    </FormDialog>
  );
}

export function AssignmentDialog({
  form,
  setForm,
  courses,
  editing,
  ...rest
}: Common & {
  form: AssignmentForm;
  setForm: Dispatch<SetStateAction<AssignmentForm>>;
  courses: Course[];
}) {
  return (
    <FormDialog
      {...rest}
      title={editing ? "Edit assignment" : "Add assignment"}
      description={editing ? "Change the details of this assignment." : "Write down what you need to hand in."}
      submitLabel={editing ? "Save changes" : "Save assignment"}
    >
      <FormField label="Title" htmlFor="assignment-title" required>
        <input
          id="assignment-title"
          required
          maxLength={200}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="e.g. Linked list assignment"
          className={inputClasses}
        />
      </FormField>

      <FormField label="Description" htmlFor="assignment-description" hint="Optional">
        <textarea
          id="assignment-description"
          rows={3}
          maxLength={2000}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="What needs to be done?"
          className={`${inputClasses} resize-none`}
        />
      </FormField>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-base-content/80">Priority</span>
        <SegmentedControl
          label="Priority"
          options={priorityOptions}
          value={form.priority}
          onChange={(priority) => setForm({ ...form, priority })}
          activeClassName={priorityActive}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Course" htmlFor="assignment-course" hint="Optional">
          <select
            id="assignment-course"
            value={form.courseId}
            onChange={(e) => setForm({ ...form, courseId: e.target.value })}
            className={inputClasses}
          >
            <option value="">No course</option>
            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Due date" htmlFor="assignment-due" hint="Optional">
          <input
            id="assignment-due"
            type="date"
            value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            className={inputClasses}
          />
        </FormField>
      </div>
    </FormDialog>
  );
}

export function EntryDialog({
  form,
  setForm,
  day,
  setDay,
  courses,
  editing,
  ...rest
}: Common & {
  form: EntryForm;
  setForm: Dispatch<SetStateAction<EntryForm>>;
  day: number;
  setDay: (day: number) => void;
  courses: Course[];
}) {
  return (
    <FormDialog
      {...rest}
      title={editing ? "Edit entry" : "Add entry"}
      description={editing ? "Change this weekly entry." : "It will repeat every week on the day you pick."}
      submitLabel={editing ? "Save changes" : "Save entry"}
    >
      <FormField label="Title" htmlFor="entry-title" required>
        <input
          id="entry-title"
          required
          maxLength={100}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="e.g. Mathematics"
          className={inputClasses}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Day" htmlFor="entry-day">
          <select
            id="entry-day"
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
            className={inputClasses}
          >
            {DAYS.map((name, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Course" htmlFor="entry-course" hint="Optional">
          <select
            id="entry-course"
            value={form.courseId}
            onChange={(e) => setForm({ ...form, courseId: e.target.value })}
            className={inputClasses}
          >
            <option value="">No course</option>
            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.name}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Start time" htmlFor="entry-start">
          <input
            id="entry-start"
            type="time"
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            className={inputClasses}
          />
        </FormField>
        <FormField label="End time" htmlFor="entry-end">
          <input
            id="entry-end"
            type="time"
            value={form.endTime}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            className={inputClasses}
          />
        </FormField>
      </div>

      <FormField label="Notes" htmlFor="entry-notes" hint="Optional">
        <textarea
          id="entry-notes"
          rows={2}
          maxLength={500}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Room, link, what to bring"
          className={`${inputClasses} resize-none`}
        />
      </FormField>
    </FormDialog>
  );
}
