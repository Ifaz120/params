
const mongoose = require("mongoose");
const Assignment = require("../models/Assignment");
const Course = require("../models/Course");

const validCategories = ["academic", "personal", "project", "other"];
const validPriorities = ["low", "medium", "high"];
const validStatuses = ["pending", "completed"];

const validDateKey = (date) => {
  if (!date) return true;

  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
};

const validateCourse = async (courseId, userId) => {
  if (courseId == null || courseId === "") return true;

  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    return false;
  }

  const course = await Course.findOne({
    _id: courseId,
    userId,
  });

  return Boolean(course);
};

// Create an assignment or task
const createAssignment = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      courseId,
      dueDate,
      priority,
    } = req.body;

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Task title is required.",
      });
    }

    if (category && !validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task category.",
      });
    }

    if (dueDate && !validDateKey(dueDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date. Use YYYY-MM-DD.",
      });
    }

    if (priority && !validPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority.",
      });
    }

    const courseIsValid = await validateCourse(courseId, req.user.id);

    if (!courseIsValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid course.",
      });
    }

    const assignment = await Assignment.create({
      userId: req.user.id,
      title: title.trim(),
      description: description || "",
      category: category || "academic",
      courseId: courseId || null,
      dueDate: dueDate || "",
      priority: priority || "medium",
    });

    return res.status(201).json({
      success: true,
      message: "Task created successfully.",
      assignment,
    });
  } catch (error) {
    console.error("Create task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create task.",
    });
  }
};

// Get assignments and tasks, with optional filters
const getAssignments = async (req, res) => {
  try {
    const { status, priority, courseId, category } = req.query;

    const filter = {
      userId: req.user.id,
    };

    if (status) {
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter.",
        });
      }

      filter.status = status;
    }

    if (priority) {
      if (!validPriorities.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid priority filter.",
        });
      }

      filter.priority = priority;
    }

    if (category) {
      if (!validCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category filter.",
        });
      }

      filter.category = category;
    }

    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid course ID.",
        });
      }

      filter.courseId = courseId;
    }

    const assignments = await Assignment.find(filter)
      .populate("courseId", "name code")
      .sort({ dueDate: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments,
    });
  } catch (error) {
    console.error("Get tasks error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tasks.",
    });
  }
};

// Update an assignment or task
const updateAssignment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "courseId",
      "dueDate",
      "priority",
      "status",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "title") &&
      (typeof updates.title !== "string" || !updates.title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Task title cannot be empty.",
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "category") &&
      !validCategories.includes(updates.category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task category.",
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "dueDate") &&
      !validDateKey(updates.dueDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date. Use YYYY-MM-DD.",
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "priority") &&
      !validPriorities.includes(updates.priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority.",
      });
    }

    if (
      Object.prototype.hasOwnProperty.call(updates, "status") &&
      !validStatuses.includes(updates.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid status.",
      });
    }

    if (Object.prototype.hasOwnProperty.call(updates, "title")) {
      updates.title = updates.title.trim();
    }

    if (Object.prototype.hasOwnProperty.call(updates, "courseId")) {
      const courseIsValid = await validateCourse(
        updates.courseId,
        req.user.id
      );

      if (!courseIsValid) {
        return res.status(400).json({
          success: false,
          message: "Invalid course.",
        });
      }

      updates.courseId = updates.courseId || null;
    }

    const assignment = await Assignment.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { $set: updates },
      { new: true, runValidators: true }
    ).populate("courseId", "name code");

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task updated successfully.",
      assignment,
    });
  } catch (error) {
    console.error("Update task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update task.",
    });
  }
};

// Delete an assignment or task
const deleteAssignment = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID.",
      });
    }

    const assignment = await Assignment.findOneAndDelete({
      _id: id,
      userId: req.user.id,
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully.",
    });
  } catch (error) {
    console.error("Delete task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete task.",
    });
  }
};

module.exports = {
  createAssignment,
  getAssignments,
  updateAssignment,
  deleteAssignment,
};
