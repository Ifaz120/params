
const express = require("express");
require("dotenv").config();

const cookieParser = require("cookie-parser");
const cors = require("cors");
const morgan = require("morgan");

const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const protect = require("./middleware/authMiddleware");
const connectDB = require("./config/db");
const workRoutes = require("./routes/workRoutes");
const studyRoutes = require("./routes/studyRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const calendarEventRoutes = require("./routes/calendarEventRoutes");
const calendarRoutes = require("./routes/calendarRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

// Logging
app.use(morgan("dev"));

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

// Start server after database connection
const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Params server running on port ${PORT}`);
    });
};

startServer().catch((error) => {
    console.error("Server startup failed:", error);
    process.exit(1);
});
