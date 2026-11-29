// Builds the Express app. This file deliberately does NOT load .env,
// connect to a database, or listen on a port, so tests can import it
// safely. server.js does those three things for the real application.
const express = require("express");

const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const { trustProxyHops } = require("./config/proxy");
const { generalLimiter } = require("./middleware/rateLimiters");
const { notFound, errorHandler } = require("./middleware/errorHandlers");

const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const protect = require("./middleware/authMiddleware");
const workRoutes = require("./routes/workRoutes");
const studyRoutes = require("./routes/studyRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const calendarEventRoutes = require("./routes/calendarEventRoutes");
const calendarRoutes = require("./routes/calendarRoutes");
const accountRoutes = require("./routes/accountRoutes");

const app = express();

// On Render the app sits behind a proxy, so the real visitor IP is in
// X-Forwarded-For. Trusting the right number of proxies (only in production)
// lets the rate limiter tell users apart. Everywhere else the header is
// ignored, so it cannot be faked to dodge the limit. See config/proxy.js.
const proxyHops = trustProxyHops();
if (proxyHops) {
    app.set("trust proxy", proxyHops);
}

// Security headers (also removes the X-Powered-By header)
app.use(helmet());

// API answers are private to the signed-in user. Tell every cache on the
// way (the browser, and Vercel's network now that /api goes through it)
// never to store them, so one person's data can never be served to another.
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

// Logging (kept quiet while running tests). "tiny" in production does not
// log IP addresses or browser details.
if (process.env.NODE_ENV === "production") {
    app.use(morgan("tiny"));
} else if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
}

// CORS configuration
const allowedOrigins = [
    "http://localhost:3000",
    process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));

// Rate limiting comes right after CORS and before any real work, so
// blocked requests cost almost nothing.
app.use(generalLimiter);

// Middleware
app.use(express.json());
app.use(cookieParser());

// Root route
app.get("/", (req, res) => {
    res.status(200).send("Params API is running!");
});

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Params API is running!"
    });
});

// Public auth routes
app.use("/api/auth", authRoutes);

// Protected routes
app.use("/api/transactions", protect, transactionRoutes);
app.use("/api/work-shifts", protect, workRoutes);
app.use("/api/study", protect, studyRoutes);
app.use("/api/assignments", protect, assignmentRoutes);
app.use("/api/calendar-events", protect, calendarEventRoutes);
app.use("/api/calendar", protect, calendarRoutes);
app.use("/api/account", protect, accountRoutes);

// Must stay last: unknown routes, then any error thrown above.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
