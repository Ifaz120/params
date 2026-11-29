// Validation for POST /api/study/courses and PATCH /api/study/courses/:id.
// Fields not listed here (userId, createdAt ...) are dropped, never stored.
const { z } = require("zod");

const courseFields = {
  name: z
    .string("Course name is required.")
    .trim()
    .min(1, "Course name is required.")
    .max(100, "Course name is too long (100 characters at most)."),
  code: z
    .string("Course code must be text.")
    .trim()
    .max(30, "Course code is too long (30 characters at most)."),
  // null clears the credits (the model's default is null).
  credits: z
    .number("Credits must be a number.")
    .finite("Credits must be a number.")
    .min(0, "Credits cannot be negative.")
    .max(100, "Credits are too large.")
    .nullable(),
  instructor: z
    .string("Instructor must be text.")
    .trim()
    .max(100, "Instructor is too long (100 characters at most)."),
  description: z
    .string("Description must be text.")
    .trim()
    .max(2000, "Description is too long (2000 characters at most)."),
};

// Create: only the name is required.
const createCourseSchema = z.object({
  name: courseFields.name,
  code: courseFields.code.optional(),
  credits: courseFields.credits.optional(),
  instructor: courseFields.instructor.optional(),
  description: courseFields.description.optional(),
});

// Update: any subset of the fields.
const updateCourseSchema = z.object(courseFields).partial();

module.exports = { createCourseSchema, updateCourseSchema };
