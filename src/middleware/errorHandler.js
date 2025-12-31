/**
 * 📚 LEARNING: Error Handler Middleware
 * 
 * Centralized error handling for the entire application.
 * 
 * Why centralized error handling?
 * - Consistent error responses
 * - Easier debugging
 * - Cleaner code (no try-catch everywhere)
 * - Proper logging
 * 
 * Express error handling:
 * - Middleware with 4 parameters (err, req, res, next)
 * - Must be defined AFTER all routes
 * - Catches all errors thrown or passed to next(err)
 */

const errorHandler = (err, req, res, next) => {
    // Log error for debugging
    console.error("❌ Error:", {
        message: err.message,
        stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
        path: req.path,
        method: req.method,
    });

    // Determine status code
    const statusCode = err.statusCode || 500;

    // Send error response
    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        ...(process.env.NODE_ENV === "development" && {
            stack: err.stack,
            error: err,
        }),
    });
};

module.exports = errorHandler;
