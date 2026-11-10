
const mongoose = require("mongoose");

const calendarEventSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    date: {
      type: String,
      required: true,
    },

    startTime: {
      type: String,
      default: "",
    },

    endTime: {
      type: String,
      default: "",
    },

    allDay: {
      type: Boolean,
      default: false,
    },

    category: {
      type: String,
      enum: [
        "personal",
        "meeting",
        "appointment",
        "birthday",
        "other",
      ],
      default: "personal",
    },

    color: {
      type: String,
      default: "violet",
    },
  },
  { timestamps: true }
);

calendarEventSchema.index({ userId: 1, date: 1 });

const CalendarEvent = mongoose.model(
  "CalendarEvent",
  calendarEventSchema
);

module.exports = CalendarEvent;
