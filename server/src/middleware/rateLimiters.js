// Rate limiting: caps how many requests one IP address can make, so
// nobody can hammer the API or guess their way through sign-in.
//
// Counters live in this server's memory. That is fine for one Render
// instance, but they reset whenever the server restarts or spins down.
// (If Params ever runs on several instances, a shared store is needed.)
const { rateLimit } = require("express-rate-limit");

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// A dashboard page makes several API calls, so the general limit is
// generous. It is a safety net against abuse, not a normal-use limit.
const GENERAL_MAX = 300;

// Only FAILED sign-ins count towards this one (see skipSuccessfulRequests).
const AUTH_FAILURE_MAX = 10;

// Every test request comes from the same IP, so the limiters would trip
// unrelated tests. They are off under test unless a test turns them on.
const skipInTests = () =>
  process.env.NODE_ENV === "test" && process.env.RATE_LIMIT_IN_TESTS !== "true";

const tooManyRequests = (message) => (req, res) =>
  res.status(429).json({ success: false, message });

const baseOptions = {
  windowMs: WINDOW_MS,
  standardHeaders: "draft-7", // sends RateLimit and Retry-After headers
  legacyHeaders: false,
  skip: skipInTests,
};

const generalLimiter = rateLimit({
  ...baseOptions,
  limit: GENERAL_MAX,
  handler: tooManyRequests("Too many requests. Please wait a few minutes and try again."),
});

const authFailureLimiter = rateLimit({
  ...baseOptions,
  limit: AUTH_FAILURE_MAX,
  skipSuccessfulRequests: true,
  handler: tooManyRequests("Too many failed sign-in attempts. Please try again in 15 minutes."),
});

module.exports = {
  generalLimiter,
  authFailureLimiter,
  GENERAL_MAX,
  AUTH_FAILURE_MAX,
};
