
const mongoose = require("mongoose");

const overrideEntrySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
    },

    startTime: {
      type: String,
      default: "",
    },

    endTime: {
      type: String,
      default: "",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: true }
);

const routineOverrideSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    routineType: {
      type: String,
      enum: ["academic", "personal"],
      required: true,
    },

    date: {
      type: String,
      required: true,
    },

    entries: {
      type: [overrideEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

routineOverrideSchema.index(
  { userId: 1, routineType: 1, date: 1 },
  { unique: true }
);

const RoutineOverride = mongoose.model(
  "RoutineOverride",
  routineOverrideSchema
);

module.exports = RoutineOverride;
