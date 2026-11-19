// Account features for the signed-in user: profile, onboarding, log out
// everywhere, data export and account deletion. Every function works on
// req.user.id only (set by the auth middleware), never on an id from the
// request, so a user can only ever act on their own account.
const mongoose = require("mongoose");
const User = require("../models/User");
const userOwnedModels = require("../models/userOwnedModels");
const { profileSchema } = require("../validation/profileSchema");
const { cookieOptions } = require("../config/cookie");
const { tourSchema } = require("../validation/tourSchema");
const { sendValidationError } = require("../validation/validate");
const { profileFields } = require("../utils/profileFields");

const notFound = (res) =>
  res.status(404).json({ success: false, message: "User not found." });

// PATCH /api/account/profile
const updateProfile = async (req, res) => {
  const parsed = profileSchema.safeParse(req.body ?? {});

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: "Please check your details and try again.",
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    });
  }

  const user = await User.findById(req.user.id);
  if (!user) return notFound(res);

  Object.assign(user, parsed.data);

  // Saving the profile ends the welcome step either way.
  user.needsOnboarding = false;

  // The profile counts as complete once all three preferences exist.
  if (user.country && user.currency && user.timezone && !user.profileCompletedAt) {
    user.profileCompletedAt = new Date();
  }

  await user.save();

  return res.status(200).json({ success: true, user: profileFields(user) });
};

// POST /api/account/onboarding/skip
const skipOnboarding = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return notFound(res);

  user.needsOnboarding = false;
  await user.save();

  return res.status(200).json({ success: true, user: profileFields(user) });
};

// POST /api/account/tours   body: { tour: "balance" } or { all: true }
// Remembers that a page's product tour was finished or skipped, or that the
// user chose "Skip all tours". $addToSet is atomic and never duplicates, so
// saving the same tour twice (or from two tabs) is harmless. It changes
// only these two fields on the caller's own account.
const markTourSeen = async (req, res) => {
  const parsed = tourSchema.safeParse(req.body ?? {});
  if (!parsed.success) return sendValidationError(res, parsed.error);

  const update = "all" in parsed.data
    ? { $set: { toursOptOut: true } }
    : { $addToSet: { toursSeen: parsed.data.tour } };

  const user = await User.findByIdAndUpdate(req.user.id, update, { returnDocument: "after" });
  if (!user) return notFound(res);

  return res.status(200).json({ success: true, user: profileFields(user) });
};

// POST /api/account/logout-all
// Bumping tokenVersion makes every login token issued before now invalid,
// on every device (see middleware/authMiddleware.js).
const logoutEverywhere = async (req, res) => {
  const result = await User.updateOne(
    { _id: req.user.id },
    { $inc: { tokenVersion: 1 } }
  );

  if (result.matchedCount === 0) return notFound(res);

  res.clearCookie("token", cookieOptions);

  return res.status(200).json({
    success: true,
    message: "You have been logged out on all devices.",
  });
};

// GET /api/account/export
// Everything the user owns, as a JSON file. Private fields (Google id,
// session version, password) are left out on purpose.
const exportData = async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) return notFound(res);

  const data = {};
  for (const { name, model } of userOwnedModels) {
    data[name] = await model.find({ userId: req.user.id }).lean();
  }

  const exportedAt = new Date();
  const day = exportedAt.toISOString().slice(0, 10);

  res.setHeader("Content-Disposition", `attachment; filename="params-export-${day}.json"`);

  return res.status(200).json({
    exportedAt,
    user: {
      name: user.name,
      email: user.email,
      picture: user.picture,
      country: user.country ?? "",
      currency: user.currency ?? "",
      timezone: user.timezone ?? "",
      createdAt: user.createdAt,
    },
    data,
  });
};

// DELETE /api/account   body: { confirmEmail }
// Permanently deletes the user and everything they own, in ONE database
// transaction: either all of it goes or none of it does.
const deleteAccount = async (req, res) => {
  const user = await User.findById(req.user.id).select("email").lean();
  if (!user) return notFound(res);

  const typed = req.body?.confirmEmail;

  // The user must type their own email address, so a stray click (or a
  // script that does not know it) cannot delete an account.
  if (typeof typed !== "string" || typed.trim().toLowerCase() !== user.email) {
    return res.status(400).json({
      success: false,
      message: "Type your email address exactly to confirm deleting your account.",
    });
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      for (const { model } of userOwnedModels) {
        await model.deleteMany({ userId: req.user.id }, { session });
      }
      await User.deleteOne({ _id: req.user.id }, { session });
    });
  } finally {
    await session.endSession();
  }

  res.clearCookie("token", cookieOptions);

  return res.status(200).json({
    success: true,
    message: "Your account and all your data have been deleted.",
  });
};

module.exports = {
  updateProfile,
  skipOnboarding,
  markTourSeen,
  logoutEverywhere,
  exportData,
  deleteAccount,
};
