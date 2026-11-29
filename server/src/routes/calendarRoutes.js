
const express = require("express");

const {
  getCalendarEvents,
} = require("../controllers/calendarController");

const router = express.Router();

router.get("/", getCalendarEvents);

module.exports = router;
