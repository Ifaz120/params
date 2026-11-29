
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      minlength: 8,
      select: false,
    },

    picture: {
      type: String,
      default: "",
    },

    // ---- Profile preferences (all optional, so accounts created before
    // these fields existed keep working without any data migration; a
    // missing field simply reads as the default below).

    // Which picture the app shows: the Google photo, or the user's initials.
    // Photos cannot be uploaded (storage is limited), see docs.
    avatar: {
      type: String,
      enum: ["photo", "initials"],
      default: "photo",
    },

    // ISO 3166-1 alpha-2 code such as "BD". "" means not chosen yet.
    country: {
      type: String,
      default: "",
    },

    // ISO 4217 code such as "BDT". A display label only: amounts are never converted.
    currency: {
      type: String,
      default: "",
    },

    // IANA timezone name such as "Asia/Dhaka". Used for display only.
    timezone: {
      type: String,
      default: "",
    },

    // True only for accounts created after the welcome step existed, until
    // they continue or skip it. Old accounts never have it, so they never
    // see the welcome screen (they get a banner instead).
    needsOnboarding: {
      type: Boolean,
      default: false,
    },

    // Set when country, currency and timezone have all been saved.
    // Drives the "Complete your profile" banner.
    profileCompletedAt: {
      type: Date,
      default: null,
    },

    // Product tour state. Optional, so accounts created before the tours
    // existed need no migration: a missing field reads as "nothing seen".
    // Names of the pages whose tour was finished or skipped.
    toursSeen: {
      type: [String],
      default: [],
    },

    // True after "Skip all tours": no tour starts by itself any more.
    toursOptOut: {
      type: Boolean,
      default: false,
    },

    // Bumped to invalidate every login session issued earlier (for example
    // when a password account is connected to Google). Accounts created
    // before this field existed are treated as version 0.
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
