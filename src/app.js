require("dotenv").config();
const express = require("express");
const { connectDB } = require("./config/db");
const { connectRedis } = require("./config/redis");
const { connectRabbitMQ } = require("./config/rabbitmq");
const errorHandler = require("./middleware/errorHandler");

/**
 * 📚 LEARNING: Express Application Setup
 * 
 * This is the main entry point of our application.
 * 
 * Initialization order:
 * 1. Load environment variables
 * 2. Create Express app
 * 3. Connect to databases (MongoDB, Redis, RabbitMQ)
 * 4. Apply middleware
 * 5. Register routes
 * 6. Error handling
 * 7. Start server
 */

const app = express();

// ============================================
// MIDDLEWARE
// ============================================

// Parse JSON request bodies
app.use(express.json());

// Parse URL-encoded bodies (for form submissions)
app.use(express.urlencoded({ extended: true }));

// Request logging (simple version)
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
});

// ============================================
// ROUTES
// ============================================

// Health check endpoint
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Workflow Orchestrator API is running! 🚀",
        version: "1.0.0",
        endpoints: {
            webhooks: "/api/webhooks",
            workflows: "/api/workflows",
        },
    });
});

// Webhook routes
app.use("/api/webhooks", require("./routes/webhooks"));

// Workflow routes
app.use("/api/workflows", require("./routes/workflows"));

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler - Route not found
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found",
        path: req.path,
    });
});

// Global error handler (must be last)
app.use(errorHandler);

// ============================================
// SERVER INITIALIZATION
// ============================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        console.log("🚀 Starting Workflow Orchestrator...\n");

        // Connect to MongoDB
        await connectDB();

        // Connect to Redis (FIXED: Added await)
        await connectRedis();

        // Connect to RabbitMQ
        await connectRabbitMQ();

        console.log("\n✅ All services connected successfully!\n");

        // Start Express server
        app.listen(PORT, () => {
            console.log(`🌐 Server running on port ${PORT}`);
            console.log(`📍 API URL: http://localhost:${PORT}`);
            console.log(`📖 Health check: http://localhost:${PORT}/\n`);
        });
    } catch (error) {
        console.error("❌ Failed to start server:", error.message);
        process.exit(1);
    }
};

// Graceful shutdown
process.on("SIGTERM", async () => {
    console.log("\n👋 SIGTERM received, shutting down gracefully...");
    const { closeRabbitMQ } = require("./config/rabbitmq");
    await closeRabbitMQ();
    process.exit(0);
});

// Start the server
startServer();

module.exports = app;