const express = require("express");

const {
  createEvent,
  getEvents,
  updateEvent,
  deleteEvent,
} = require("../controllers/calendarEventController");

const router = express.Router();

router.post("/", createEvent);
router.get("/", getEvents);
router.patch("/:id", updateEvent);
router.delete("/:id", deleteEvent);

module.exports = router;
