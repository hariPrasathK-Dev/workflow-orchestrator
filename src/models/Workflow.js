const mongoose = require("mongoose");

/**
 * 📚 LEARNING: Workflow Model
 * 
 * A workflow is a series of automated actions triggered by an event.
 * 
 * Structure:
 * Trigger → Step 1 → Step 2 → Step 3 → Complete
 * 
 * Example Workflow:
 * {
 *   name: "New User Onboarding",
 *   trigger: { type: "webhook", webhookId: "user-signup" },
 *   steps: [
 *     { type: "email", action: "send_welcome_email", config: {...} },
 *     { type: "http", action: "add_to_crm", config: {...} },
 *     { type: "slack", action: "notify_team", config: {...} }
 *   ]
 * }
 */

const workflowSchema = new mongoose.Schema(
    {
        // Workflow name
        name: {
            type: String,
            required: true,
            trim: true,
        },

        // Description of what this workflow does
        description: {
            type: String,
            trim: true,
        },

        // What triggers this workflow?
        trigger: {
            type: {
                type: String,
                enum: ["webhook", "schedule", "manual"], // Different trigger types
                required: true,
            },
            // For webhook triggers
            webhookId: String,
            // For scheduled triggers (cron expression)
            schedule: String,
        },

        // Array of steps to execute in order
        steps: [
            {
                // Step name
                name: {
                    type: String,
                    required: true,
                },

                // Type of action (email, http, slack, etc.)
                type: {
                    type: String,
                    enum: ["email", "http", "slack", "delay", "condition"],
                    required: true,
                },

                // Configuration specific to this action type
                config: {
                    type: mongoose.Schema.Types.Mixed, // Flexible object
                    required: true,
                },

                // Order of execution
                order: {
                    type: Number,
                    required: true,
                },

                // Should workflow continue if this step fails?
                continueOnError: {
                    type: Boolean,
                    default: false,
                },
            },
        ],

        // Is this workflow active?
        isActive: {
            type: Boolean,
            default: true,
        },

        // Execution statistics
        stats: {
            totalExecutions: {
                type: Number,
                default: 0,
            },
            successfulExecutions: {
                type: Number,
                default: 0,
            },
            failedExecutions: {
                type: Number,
                default: 0,
            },
            lastExecutedAt: Date,
        },

        // Owner of this workflow
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true,
    }
);

// Index for faster lookups
workflowSchema.index({ "trigger.type": 1 });
workflowSchema.index({ isActive: 1 });

module.exports = mongoose.model("Workflow", workflowSchema);
