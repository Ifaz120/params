
const mongoose = require("mongoose");

const workShiftSchema = new mongoose.Schema(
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

    date: {
      type: Date,
      required: true,
    },

    durationHours: {
      type: Number,
      required: true,
      min: 0.1,
    },

    hourlyRate: {
      type: Number,
      required: true,
      min: 0.01,
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["scheduled", "completed"],
      default: "scheduled",
    },

    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Transaction",
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// A transaction may belong to at most one shift. Only real links are
// indexed: unlinked shifts store null, which a plain unique index would
// treat as a duplicate value.
workShiftSchema.index(
  { transactionId: 1 },
  {
    unique: true,
    partialFilterExpression: { transactionId: { $type: "objectId" } },
  }
);

// The list endpoint asks for one user's shifts, newest first.
workShiftSchema.index({ userId: 1, date: -1 });

const WorkShift = mongoose.model("WorkShift", workShiftSchema);

module.exports = WorkShift;
