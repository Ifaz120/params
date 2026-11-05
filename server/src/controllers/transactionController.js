const Transaction = require("../models/Transaction");

//creating transaction

const createTransaction = async (req, res) => {
  try {
    const { type, amount, category, description, date } = req.body;

    //create er case e Transaction.create korbo , ar update er case e Transaction.find korbo
    const transaction = await Transaction.create({
      userId: req.user.id,
      type,
      amount,
      category,
      description,
      date,
    });

    res.status(201).json({
      success: true,
      message: "Transaction created successfully",
      data: transaction,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

//get all transaction

const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({
      userID: req.user.id,
    }).sort({ date: -1 });

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//get balance sum

const getBalanceSummary = async (req, res) => {
  try {
    const summary = await Transaction.aggregate([
      {
        $match: {
          userId: new (require("mongoose").Types.ObjectId)(req.user.id),
        },
      },
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
        },
      },
    ]);
    const income = summary.find((item) => item._id === "income"?.total || 0);
    const expense = summary.find((item) => item._id === "expense"?.total || 0);

    res.status(200).json({
      success: true,
      data: {
        income,
        expense,
        balance: income - expense,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

//transaction delete korar func

const deleteTransaction = async(req,res)=>{
    try{
        const transaction = await Transaction.findOneAndDelete({
            _id:req.params.id,
            userId:req.user.id,
        });

        if(!transaction){
            return res.status(404).json({
                success: false,
        message: "Transaction not found",
            })
        }

        res.status(200).json({
          success: true,
      message: "Transaction deleted successfully",
        });
    }
    catch(error){
      res.status(500).json({
      success: false,
      message: error.message,
    });
    }
}

module.exports ={
  createTransaction,
  getTransactions,
  getBalanceSummary,
  deleteTransaction,
}
