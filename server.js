
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const User = require("./models/User");
const RevokedToken = require("./models/RevokedToken");

// Routes
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const commentRoutes = require("./routes/commentRoutes");
const reportRoutes = require("./routes/reportRoutes");
const indicatorRoutes = require("./routes/indicatorRoutes");
const moderationRoutes = require("./routes/moderationRoutes");
const verifyRoutes = require("./routes/verifyRoutes");


// Initialize Express
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect routes
app.use("/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/indicators", indicatorRoutes);
app.use("/api/verify", verifyRoutes);
app.use("/api/moderation", moderationRoutes);

// Report routes
app.use("/api/reports", reportRoutes);

// Comment routes
app.use("/api/reports", commentRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("SCAMSHIELD API is running!");
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Invalid JSON request body." });
    }
    if (error.type === "entity.too.large") {
        return res.status(413).json({ error: "Request body is too large." });
    }
    console.error("Request failed:", error.name);
    return res.status(500).json({ error: "The server could not complete this request." });
});

// Server port
const PORT = process.env.PORT || 5050;
// Cloud hosts (like Render) need 0.0.0.0. Locally, .env sets HOST=127.0.0.1.
const HOST = process.env.HOST || "0.0.0.0";

// Start server after MongoDB connects
const startServer = async () => {
    try {
        if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required");
        await connectDB();
        await Promise.all([User.init(), RevokedToken.init()]);

        app.listen(PORT, HOST, () => {
            console.log(`SCAMSHIELD server running on port ${PORT}`);
            console.log(`API URL: http://${HOST}:${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start SCAMSHIELD:", error.message);
        process.exit(1);
    }
};

// Run server
if (require.main === module) startServer();

module.exports = app;
