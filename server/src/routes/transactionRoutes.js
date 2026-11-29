const express = require("express");

const { createTransaction,
  getTransactions,
  getBalanceSummary,
  deleteTransaction,} = require("../controllers/transactionController");

  const router= express.Router();

  router.get("/summary",getBalanceSummary);
  router.post("/",createTransaction);
  router.get("/",getTransactions);
  router.delete("/:id",deleteTransaction);

  module.exports= router;

  
