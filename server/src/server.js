// Entry point for the real application: loads .env, connects to the
// database and starts listening. The Express app itself lives in app.js.
// dotenv must load BEFORE app.js is required, because some modules read
// environment variables when they are first loaded.
require("dotenv").config();

const { validateEnv } = require("./config/env");

// Stop immediately, with a clear message, if required settings are missing.
validateEnv();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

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
