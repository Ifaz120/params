
const express = require("express");

const {
  createWorkShift,
  getWorkShifts,
  updateWorkShift,
  completeWorkShift,
  reopenWorkShift,
  deleteWorkShift,
} = require("../controllers/workController");

const router = express.Router();

router.post("/", createWorkShift);
router.get("/", getWorkShifts);
router.patch("/:id", updateWorkShift);
router.patch("/:id/complete", completeWorkShift);
router.patch("/:id/reopen", reopenWorkShift);
router.delete("/:id", deleteWorkShift);

module.exports = router;
