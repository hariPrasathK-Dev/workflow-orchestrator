const mongoose = require("mongoose");

/**
 * 📚 LEARNING: Error Log Model (Feature 4)
 * 
 * This model stores detailed error information for failed workflow steps.
 * 
 * Why track errors separately?
 * 1. Debugging - See full error context
 * 2. Monitoring - Track error patterns
 * 3. Alerts - Notify on critical errors
 * 4. Analytics - Error rates and trends
 * 
 * Error Types:
 * - transient: Temporary failures (network timeout, rate limit)
 * - permanent: Configuration errors, invalid data
 * - network: Connection issues
 * - timeout: Operation took too long
 * - validation: Invalid input
 * - unknown: Uncategorized errors
 */

const errorLogSchema = new mongoose.Schema({
    // Workflow context
    workflowId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workflow",
        required: true,
        index: true,
    },
    executionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "WorkflowExecution",
        required: true,
        index: true,
    },

    // Step information
    stepName: {
        type: String,
        required: true,
    },
    stepType: {
        type: String,
        required: true,
    },

    // Error details
    errorType: {
        type: String,
        enum: ['transient', 'permanent', 'network', 'timeout', 'validation', 'unknown'],
        default: 'unknown',
    },
    errorMessage: {
        type: String,
        required: true,
    },
    errorStack: {
        type: String,
    },

    // Retry information
    attemptNumber: {
        type: Number,
        default: 1,
    },
    maxRetries: {
        type: Number,
        default: 3,
    },

    // Context
    context: {
        type: mongoose.Schema.Types.Mixed,
    },

    // Timestamp
    timestamp: {
        type: Date,
        default: Date.now,
        index: true,
    },
}, {
    timestamps: true,
});

// Index for querying errors by workflow
errorLogSchema.index({ workflowId: 1, timestamp: -1 });

// Index for querying errors by type
errorLogSchema.index({ errorType: 1, timestamp: -1 });

module.exports = mongoose.model("ErrorLog", errorLogSchema);
