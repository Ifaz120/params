// Builds the Express app. This file deliberately does NOT load .env,
// connect to a database, or listen on a port, so tests can import it
// safely. server.js does those three things for the real application.
const express = require("express");

const cookieParser = require("cookie-parser");
const cors = require("cors");
const morgan = require("morgan");

const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const protect = require("./middleware/authMiddleware");
const workRoutes = require("./routes/workRoutes");
const studyRoutes = require("./routes/studyRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const calendarEventRoutes = require("./routes/calendarEventRoutes");
const calendarRoutes = require("./routes/calendarRoutes");

const app = express();

// Logging (kept quiet while running tests)
if (process.env.NODE_ENV !== "test") {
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

module.exports = app;
