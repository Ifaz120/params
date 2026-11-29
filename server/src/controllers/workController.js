
const mongoose = require("mongoose");
const WorkShift = require("../models/WorkShift");
const Transaction = require("../models/Transaction");
const {
  createWorkShiftSchema,
  updateWorkShiftSchema,
  completeWorkShiftSchema,
  payWorkShiftsSchema,
} = require("../validation/workShiftSchema");
const { sendValidationError } = require("../validation/validate");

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

// An Error that carries the HTTP status to answer with. Thrown inside a
// database transaction, it aborts the transaction and becomes the response.
const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// What a shift is expected to pay: hours x rate, rounded to cents.
const expectedEarnings = (shift) =>
  Number((shift.durationHours * shift.hourlyRate).toFixed(2));

// "2026-03-10", used in descriptions so two payments for shifts with the same
// title can be told apart in Balance.
const dayText = (date) => new Date(date).toISOString().slice(0, 10);

// Creates the income Transaction for a shift inside `session` and returns it.
// The shift owns it (ADR 0003): reopening or deleting the shift removes it.
async function createEarningsTransaction({ userId, shift, amount, date, session, paidLater }) {
  const [transaction] = await Transaction.create(
    [
      {
        userId,
        type: "income",
        amount,
        category: "Work earnings",
        description: paidLater
          ? `Earnings from ${shift.title} (shift on ${dayText(shift.date)})`
          : `Earnings from ${shift.title}`,
        date,
      },
    ],
    { session }
  );
  return transaction;
}

// Create a work shift
const createWorkShift = async (req, res) => {
  try {
    const parsed = createWorkShiftSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const { title, date, durationHours, hourlyRate, notes } = parsed.data;

    const shift = await WorkShift.create({
      userId: req.user.id,
      title,
      date,
      durationHours,
      hourlyRate,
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

    const parsed = updateWorkShiftSchema.safeParse(req.body ?? {});

    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    const { title, date, durationHours, hourlyRate, notes } = parsed.data;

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

    if (title !== undefined) shift.title = title;
    if (date !== undefined) shift.date = date;
    if (durationHours !== undefined) shift.durationHours = durationHours;
    if (hourlyRate !== undefined) shift.hourlyRate = hourlyRate;
    if (notes !== undefined) shift.notes = notes;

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

// Complete a shift. The body says whether the money has arrived:
//   paid (default) -> its income Transaction is created now, as before;
//   not paid       -> the shift is completed but owed (`paid: false`), with no
//                     Transaction. Balance shows it under "Owed to you" until
//                     it is marked as paid (payWorkShifts below).
const completeWorkShift = async (req, res) => {
  if (rejectInvalidId(req, res)) return;

  const parsed = completeWorkShiftSchema.safeParse(req.body ?? {});

  if (!parsed.success) {
    return sendValidationError(res, parsed.error);
  }

  const { paid, amount, paidOn } = parsed.data;

  const session = await mongoose.startSession();

  try {
    let completedShift;

    await session.withTransaction(async () => {
      const shift = await WorkShift.findOne({
        _id: req.params.id,
        userId: req.user.id,
      }).session(session);

      if (!shift) {
        throw httpError(404, "Work shift not found.");
      }

      if (shift.status === "completed") {
        throw httpError(409, "This shift has already been completed.");
      }

      shift.status = "completed";
      shift.completedAt = new Date();
      shift.paid = paid;

      if (paid) {
        const date = paidOn ?? shift.date;
        const transaction = await createEarningsTransaction({
          userId: req.user.id,
          shift,
          amount: amount ?? expectedEarnings(shift),
          date,
          session,
          paidLater: false,
        });

        shift.transactionId = transaction._id;
        shift.paidAt = date;
      } else {
        shift.transactionId = null;
        shift.paidAt = null;
      }

      await shift.save({ session });

      completedShift = shift;
    });

    return res.status(200).json({
      success: true,
      message: paid
        ? "Shift completed and earnings added to your balance."
        : "Shift completed. Its earnings are waiting under Owed to you in Balance.",
      data: completedShift,
    });
  } catch (error) {
    console.error("Complete work shift error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Server error while completing work shift.",
    });
  } finally {
    await session.endSession();
  }
};

// Mark one or more owed shifts as paid (POST /api/work-shifts/pay).
// Each shift gets its own income Transaction dated on the payment day, with
// the amount the person received (default hours x rate). It is all or
// nothing: if any shift is missing, not the caller's, or not owed, nothing
// is paid.
const payWorkShifts = async (req, res) => {
  const parsed = payWorkShiftsSchema.safeParse(req.body ?? {});

  if (!parsed.success) {
    return sendValidationError(res, parsed.error);
  }

  const { payments } = parsed.data;
  const paidOn = parsed.data.paidOn ?? new Date();
  const ids = payments.map((payment) => payment.shiftId);

  const session = await mongoose.startSession();

  try {
    let paidShifts = [];
    let total = 0;

    await session.withTransaction(async () => {
      // Reset on every attempt: withTransaction may retry this function.
      paidShifts = [];
      total = 0;

      // Only the caller's shifts are found; another person's id looks
      // exactly like a missing one (404), so nothing leaks about it.
      const shifts = await WorkShift.find({
        _id: { $in: ids },
        userId: req.user.id,
      }).session(session);

      if (shifts.length !== ids.length) {
        throw httpError(404, "One or more of these shifts were not found.");
      }

      const byId = new Map(shifts.map((shift) => [String(shift._id), shift]));

      for (const payment of payments) {
        const shift = byId.get(payment.shiftId.toLowerCase());

        if (shift.status !== "completed" || shift.paid !== false) {
          throw httpError(409, `"${shift.title}" is not waiting for payment.`);
        }

        const amount = payment.amount ?? expectedEarnings(shift);

        const transaction = await createEarningsTransaction({
          userId: req.user.id,
          shift,
          amount,
          date: paidOn,
          session,
          paidLater: true,
        });

        // The filter repeats the checks above, so a shift paid by a request
        // running at the same moment is not paid twice.
        const updated = await WorkShift.findOneAndUpdate(
          { _id: shift._id, userId: req.user.id, status: "completed", paid: false },
          { $set: { paid: true, paidAt: paidOn, transactionId: transaction._id } },
          { returnDocument: "after", session }
        );

        if (!updated) {
          throw httpError(409, `"${shift.title}" is not waiting for payment.`);
        }

        paidShifts.push(updated);
        total += amount;
      }
    });

    total = Number(total.toFixed(2));
    const count = paidShifts.length;

    return res.status(200).json({
      success: true,
      message: `${count} ${count === 1 ? "shift" : "shifts"} marked as paid.`,
      data: { shifts: paidShifts, total },
    });
  } catch (error) {
    console.error("Pay work shifts error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Server error while marking shifts as paid.",
    });
  } finally {
    await session.endSession();
  }
};

// Reopen a completed shift: its earnings are removed from the balance (or,
// if it was still owed, it leaves the "Owed to you" list) and the shift goes
// back to "scheduled" so it can be edited or completed again.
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
      shift.paid = null;
      shift.paidAt = null;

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
  payWorkShifts,
  reopenWorkShift,
  deleteWorkShift,
};
