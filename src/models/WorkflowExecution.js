const mongoose = require("mongoose");

/**
 * 📚 LEARNING: Workflow Execution Model
 * 
 * This model tracks each time a workflow runs.
 * 
 * Why track executions?
 * 1. Debugging - See what went wrong
 * 2. Monitoring - Track success/failure rates
 * 3. Auditing - Know when and why workflows ran
 * 4. Analytics - Understand usage patterns
 */

const workflowExecutionSchema = new mongoose.Schema(
    {
        // Which workflow was executed
        workflowId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Workflow",
            required: true,
        },

        // Which webhook triggered it (if applicable)
        webhookId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Webhook",
        },

        // Execution status
        status: {
            type: String,
            enum: ["pending", "running", "completed", "failed", "cancelled"],
            default: "pending",
        },

        // Input data that triggered the workflow
        inputData: {
            type: mongoose.Schema.Types.Mixed,
        },

        // Results from each step
        stepResults: [
            {
                stepName: String,
                stepType: String,
                status: {
                    type: String,
                    enum: ["pending", "running", "success", "failed", "skipped"],
                },
                output: mongoose.Schema.Types.Mixed,
                error: String,
                startedAt: Date,
                completedAt: Date,
                duration: Number, // milliseconds
            },
        ],

        // Overall execution times
        startedAt: {
            type: Date,
            default: Date.now,
        },

        completedAt: Date,

        // Total duration in milliseconds
        duration: Number,

        // Error message if execution failed
        error: {
            message: String,
            stack: String,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes for querying executions
workflowExecutionSchema.index({ workflowId: 1, createdAt: -1 });
workflowExecutionSchema.index({ status: 1 });
workflowExecutionSchema.index({ webhookId: 1 });

module.exports = mongoose.model("WorkflowExecution", workflowExecutionSchema);
