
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

    // Whether the money for a completed shift has been received.
    //   true  = paid: `transactionId` points to its income Transaction.
    //   false = owed: completed, but the employer has not paid yet, so there
    //           is no Transaction. Balance lists it under "Owed to you".
    //   null  = not decided: scheduled shifts, and completed shifts saved
    //           before this field existed (those were always paid on
    //           completion, so code treats only `false` as owed).
    paid: {
      type: Boolean,
      default: null,
    },

    // The day the money arrived (the date of its income Transaction).
    paidAt: {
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
