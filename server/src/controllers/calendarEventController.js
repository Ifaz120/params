
const CalendarEvent = require("../models/CalendarEvent");

const validCategories = [
  "personal",
  "meeting",
  "appointment",
  "birthday",
  "other",
];

const validDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T12:00:00.000Z`);

  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date;
};

const validTime = (time) => {
  return typeof time === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
};

const validateEventData = (data) => {
  const {
    title,
    date,
    startTime = "",
    endTime = "",
    allDay = false,
    category = "personal",
  } = data;

  if (typeof title !== "string" || !title.trim()) {
    return "Event title is required.";
  }

  if (!validDate(date)) {
    return "Please provide a valid date in YYYY-MM-DD format.";
  }

  if (typeof allDay !== "boolean") {
    return "allDay must be true or false.";
  }

  if (!validCategories.includes(category)) {
    return "Invalid event category.";
  }

  if (typeof startTime !== "string" || typeof endTime !== "string") {
    return "Start time and end time must be strings.";
  }

  if (allDay) {
    if (startTime || endTime) {
      return "All-day events cannot have start or end times.";
    }
  } else {
    if (Boolean(startTime) !== Boolean(endTime)) {
      return "Please provide both start time and end time.";
    }

    if (startTime || endTime) {
      if (!validTime(startTime) || !validTime(endTime)) {
        return "Please provide valid times in HH:mm format.";
      }

      if (endTime <= startTime) {
        return "End time must be later than start time.";
      }
    }
  }

  return null;
};

// CREATE EVENT
const createEvent = async (req, res) => {
  try {
    const validationError = validateEventData(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      title,
      description = "",
      date,
      startTime = "",
      endTime = "",
      allDay = false,
      category = "personal",
      color = "violet",
    } = req.body;

    const event = await CalendarEvent.create({
      userId: req.user.id,
      title: title.trim(),
      description,
      date,
      startTime,
      endTime,
      allDay,
      category,
      color,
    });

    return res.status(201).json({
      success: true,
      message: "Calendar event created successfully.",
      event,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create calendar event.",
    });
  }
};

// GET ALL EVENTS
const getEvents = async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;

    const filter = {
      userId: req.user.id,
    };

    if (startDate || endDate) {
      if (
        (startDate && !validDate(startDate)) ||
        (endDate && !validDate(endDate))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid date range. Use YYYY-MM-DD format.",
        });
      }

      filter.date = {};

      if (startDate) filter.date.$gte = startDate;
      if (endDate) filter.date.$lte = endDate;

      if (startDate && endDate && startDate > endDate) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be later than end date.",
        });
      }
    }

    if (category) {
      if (!validCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid event category.",
        });
      }

      filter.category = category;
    }

    const events = await CalendarEvent.find(filter).sort({
      date: 1,
      startTime: 1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch calendar events.",
    });
  }
};

// UPDATE EVENT
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    const event = await CalendarEvent.findOne({
      _id: id,
      userId: req.user.id,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Calendar event not found.",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "date",
      "startTime",
      "endTime",
      "allDay",
      "category",
      "color",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updatedData = {
      ...event.toObject(),
      ...updates,
    };

    const validationError = validateEventData(updatedData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    if (
      updates.title !== undefined &&
      typeof updates.title !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Title must be a string.",
      });
    }

    if (updates.description !== undefined &&
      typeof updates.description !== "string") {
      return res.status(400).json({
        success: false,
        message: "Description must be a string.",
      });
    }

    if (updates.color !== undefined &&
      (typeof updates.color !== "string" || !updates.color.trim())) {
      return res.status(400).json({
        success: false,
        message: "Color must be a non-empty string.",
      });
    }

    Object.assign(event, updates);

    await event.save();

    return res.status(200).json({
      success: true,
      message: "Calendar event updated successfully.",
      event,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update calendar event.",
    });
  }
};

// DELETE EVENT
const deleteEvent = async (req, res) => {
  try {
    const event = await CalendarEvent.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Calendar event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Calendar event deleted successfully.",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to delete calendar event.",
    });
  }
};

module.exports = {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
};
