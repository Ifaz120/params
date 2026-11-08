const mongoose = require("mongoose");

const routineEntrySchema = new mongoose.Schema(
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

    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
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

const routineSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: ["academic", "personal"],
      required: true,
    },

    entries: {
      type: [routineEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

routineSchema.index(
  { userId: 1, type: 1 },
  { unique: true }
);

const Routine = mongoose.model("Routine", routineSchema);

module.exports = Routine;
