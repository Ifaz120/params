// Validation for POST /api/assignments and PATCH /api/assignments/:id.
// (The interface says "Task", the code says "assignment", see GLOSSARY.md.)
//
// Whether `courseId` belongs to the logged-in user still needs the database,
// so the controller checks that after this schema passes.
// Fields not listed here (userId, createdAt ...) are dropped, never stored.
const { z } = require("zod");
const { dateKeyField } = require("./fields");

const taskFields = {
  title: z
    .string("Task title is required.")
    .trim()
    .min(1, "Task title is required.")
    .max(200, "Task title is too long (200 characters at most)."),
  description: z
    .string("Description must be text.")
    .trim()
    .max(2000, "Description is too long (2000 characters at most)."),
  category: z.enum(["academic", "personal", "project", "other"], "Invalid task category."),
  priority: z.enum(["low", "medium", "high"], "Invalid priority."),
  dueDate: dateKeyField("Invalid due date. Use YYYY-MM-DD."),
  // null or "" means "no course".
  courseId: z
    .string("Invalid course.")
    .regex(/^([0-9a-fA-F]{24})?$/, "Invalid course.")
    .nullable(),
};

// Create: only the title is required.
const createTaskSchema = z.object({
  title: taskFields.title,
  description: taskFields.description.optional(),
  category: taskFields.category.optional(),
  priority: taskFields.priority.optional(),
  dueDate: taskFields.dueDate.optional(),
  courseId: taskFields.courseId.optional(),
});

// Update: any subset, plus `status`, but at least one field.
const updateTaskSchema = z
  .object({
    ...taskFields,
    status: z.enum(["pending", "completed"], "Invalid status."),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "No valid fields provided for update.");

module.exports = { createTaskSchema, updateTaskSchema };
