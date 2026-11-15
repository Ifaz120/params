
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const WorkShift = require("../models/WorkShift");

// Create transaction
const createTransaction = async (req, res) => {
  try {
    const { type, amount, category, description, date } = req.body;

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction type.",
      });
    }

    if (!amount || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid amount.",
      });
    }

    if (!category || !category.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category is required.",
      });
    }

    const transaction = await Transaction.create({
      userId: req.user.id,
      type,
      amount: Number(amount),
      category,
      description,
      date: date || Date.now(),
    });

    res.status(201).json({
      success: true,
      message: "Transaction created successfully.",
      data: transaction,
    });
  } catch (error) {
    console.error("Create transaction error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while creating transaction.",
    });
  }
};

// Get all transactions belonging to the logged-in user
const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({
      userId: req.user.id,
    }).sort({ date: -1 });

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    console.error("Get transactions error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching transactions.",
    });
  }
};

// Get balance summary
const getBalanceSummary = async (req, res) => {
  try {
    const summary = await Transaction.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(req.user.id),
        },
      },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
        },
      },
    ]);

    const income =
      summary.find((item) => item._id === "income")?.total || 0;

    const expense =
      summary.find((item) => item._id === "expense")?.total || 0;

    res.status(200).json({
      success: true,
      data: {
        income,
        expense,
        balance: income - expense,
      },
    });
  } catch (error) {
    console.error("Balance summary error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while calculating balance.",
    });
  }
};

// Delete transaction
const deleteTransaction = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction id.",
      });
    }

    // Earnings created by a completed work shift belong to that shift.
    // Deleting them here would leave the shift "completed" with no money,
    // so the user must reopen or delete the shift instead.
    const linkedShift = await WorkShift.exists({
      transactionId: req.params.id,
      userId: req.user.id,
    });

    if (linkedShift) {
      return res.status(409).json({
        success: false,
        message:
          "This transaction comes from a completed work shift. Reopen or delete the shift in Work to remove it.",
      });
    }

    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Transaction deleted successfully.",
    });
  } catch (error) {
    console.error("Delete transaction error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while deleting transaction.",
    });
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  getBalanceSummary,
  deleteTransaction,
};
