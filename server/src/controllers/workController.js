
const mongoose = require("mongoose");
const WorkShift = require("../models/WorkShift");
const Transaction = require("../models/Transaction");

// Reject malformed ids with a clear 400 instead of a server error.
const rejectInvalidId = (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({
      success: false,
      message: "Invalid work shift id.",
    });
    return true;
  }
  return false;
};

// Create a work shift
const createWorkShift = async (req, res) => {
  try {
    const { title, date, durationHours, hourlyRate, notes } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Shift title is required.",
      });
    }

    if (!date || Number.isNaN(new Date(date).getTime())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid shift date.",
      });
    }

    if (
      !Number.isFinite(Number(durationHours)) ||
      Number(durationHours) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid working hours.",
      });
    }

    if (
      !Number.isFinite(Number(hourlyRate)) ||
      Number(hourlyRate) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid hourly rate.",
      });
    }

    const shift = await WorkShift.create({
      userId: req.user.id,
      title,
      date: new Date(date),
      durationHours: Number(durationHours),
      hourlyRate: Number(hourlyRate),
      notes,
    });

    return res.status(201).json({
      success: true,
      message: "Work shift created successfully.",
      data: shift,
    });
  } catch (error) {
    console.error("Create work shift error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating work shift.",
    });
  }
};

// Get all shifts belonging to the logged-in user
const getWorkShifts = async (req, res) => {
  try {
    const shifts = await WorkShift.find({
      userId: req.user.id,
    }).sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: shifts.length,
      data: shifts,
    });
  } catch (error) {
    console.error("Get work shifts error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching work shifts.",
    });
  }
};

// Update a scheduled shift
const updateWorkShift = async (req, res) => {
  try {
    if (rejectInvalidId(req, res)) return;

    const { title, date, durationHours, hourlyRate, notes } = req.body;

    const shift = await WorkShift.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!shift) {
      return res.status(404).json({
        success: false,
        message: "Work shift not found.",
      });
    }

    if (shift.status === "completed") {
      return res.status(400).json({
        success: false,
        message: "Completed shifts cannot be edited.",
      });
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Shift title cannot be empty.",
        });
      }
      shift.title = title.trim();
    }

    if (date !== undefined) {
      if (Number.isNaN(new Date(date).getTime())) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid shift date.",
        });
      }
      shift.date = new Date(date);
    }

    if (durationHours !== undefined) {
      if (!Number.isFinite(Number(durationHours)) || Number(durationHours) <= 0) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid working hours.",
        });
      }
      shift.durationHours = Number(durationHours);
    }

    if (hourlyRate !== undefined) {
      if (!Number.isFinite(Number(hourlyRate)) || Number(hourlyRate) <= 0) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid hourly rate.",
        });
      }
      shift.hourlyRate = Number(hourlyRate);
    }

    if (notes !== undefined) {
      shift.notes = notes;
    }

    await shift.save();

    return res.status(200).json({
      success: true,
      message: "Work shift updated successfully.",
      data: shift,
    });
  } catch (error) {
    console.error("Update work shift error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating work shift.",
    });
  }
};

// Complete a shift and create its income transaction
const completeWorkShift = async (req, res) => {
  if (rejectInvalidId(req, res)) return;

  const session = await mongoose.startSession();

  try {
    let completedShift;

    await session.withTransaction(async () => {
      const shift = await WorkShift.findOne({
        _id: req.params.id,
        userId: req.user.id,
      }).session(session);

      if (!shift) {
        const error = new Error("Work shift not found.");
        error.statusCode = 404;
        throw error;
      }

      if (shift.status === "completed") {
        const error = new Error("This shift has already been completed.");
        error.statusCode = 409;
        throw error;
      }

      const earnings = shift.durationHours * shift.hourlyRate;

      const [transaction] = await Transaction.create(
        [
          {
            userId: req.user.id,
            type: "income",
            amount: Number(earnings.toFixed(2)),
            category: "Work earnings",
            description: `Earnings from ${shift.title}`,
            date: shift.date,
          },
        ],
        { session }
      );

      shift.status = "completed";
      shift.transactionId = transaction._id;
      shift.completedAt = new Date();

      await shift.save({ session });

      completedShift = shift;
    });

    return res.status(200).json({
      success: true,
      message: "Shift completed and earnings added to your balance.",
      data: completedShift,
    });
  } catch (error) {
    console.error("Complete work shift error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Server error while completing work shift.",
    });
  } finally {
    await session.endSession();
  }
};

// Reopen a completed shift: its earnings are removed from the balance and
// the shift goes back to "scheduled" so it can be edited or completed again.
// The transaction removal and the shift update succeed or fail together.
const reopenWorkShift = async (req, res) => {
  if (rejectInvalidId(req, res)) return;

  const session = await mongoose.startSession();

  try {
    let reopenedShift;

    await session.withTransaction(async () => {
      const shift = await WorkShift.findOne({
        _id: req.params.id,
        userId: req.user.id,
      }).session(session);

      if (!shift) {
        const error = new Error("Work shift not found.");
        error.statusCode = 404;
        throw error;
      }

      if (shift.status !== "completed") {
        const error = new Error("Only a completed shift can be reopened.");
        error.statusCode = 409;
        throw error;
      }

      // The transaction may already be gone (data from before this was
      // handled); that is fine, there is simply nothing to remove.
      if (shift.transactionId) {
        await Transaction.deleteOne(
          { _id: shift.transactionId, userId: req.user.id },
          { session }
        );
      }

      shift.status = "scheduled";
      shift.transactionId = null;
      shift.completedAt = null;

      await shift.save({ session });

      reopenedShift = shift;
    });

    return res.status(200).json({
      success: true,
      message: "Shift reopened and its earnings removed from your balance.",
      data: reopenedShift,
    });
  } catch (error) {
    console.error("Reopen work shift error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Server error while reopening work shift.",
    });
  } finally {
    await session.endSession();
  }
};

// Delete a shift. If it was completed, its earnings are removed from the
// balance too, so the balance returns to what it was before the shift.
// The transaction removal and the shift removal succeed or fail together.
const deleteWorkShift = async (req, res) => {
  if (rejectInvalidId(req, res)) return;

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const shift = await WorkShift.findOne({
        _id: req.params.id,
        userId: req.user.id,
      }).session(session);

      if (!shift) {
        const error = new Error("Work shift not found.");
        error.statusCode = 404;
        throw error;
      }

      if (shift.status === "completed" && shift.transactionId) {
        await Transaction.deleteOne(
          { _id: shift.transactionId, userId: req.user.id },
          { session }
        );
      }

      await WorkShift.deleteOne({ _id: shift._id }, { session });
    });

    return res.status(200).json({
      success: true,
      message: "Work shift deleted successfully.",
    });
  } catch (error) {
    console.error("Delete work shift error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Server error while deleting work shift.",
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  createWorkShift,
  getWorkShifts,
  updateWorkShift,
  completeWorkShift,
  reopenWorkShift,
  deleteWorkShift,
};
