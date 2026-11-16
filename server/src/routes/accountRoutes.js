const express = require("express");

const {
  updateProfile,
  skipOnboarding,
  logoutEverywhere,
  exportData,
  deleteAccount,
} = require("../controllers/accountController");

// Mounted in app.js behind the `protect` middleware, so every route here
// already has req.user.
const router = express.Router();

router.patch("/profile", updateProfile);
router.post("/onboarding/skip", skipOnboarding);
router.post("/logout-all", logoutEverywhere);
router.get("/export", exportData);
router.delete("/", deleteAccount);

module.exports = router;
