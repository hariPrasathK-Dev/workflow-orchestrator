const mongoose = require("mongoose");

/**
 * 📚 LEARNING: Webhook Model
 * 
 * A webhook is an HTTP endpoint that receives events from external services.
 * 
 * Example: When a user signs up on your website, you might want to:
 * 1. Send them a welcome email
 * 2. Add them to a Slack channel
 * 3. Create a record in your CRM
 * 
 * Instead of doing all this synchronously (slow), you:
 * 1. Receive the webhook event
 * 2. Push it to a queue (RabbitMQ)
 * 3. Return success immediately
 * 4. Workers process the queue in the background
 * 
 * This model stores webhook configurations.
 */

const webhookSchema = new mongoose.Schema(
    {
        // Unique identifier for this webhook (used in URL)
        webhookId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        // Human-readable name
        name: {
            type: String,
            required: true,
            trim: true,
        },

        // Description of what this webhook does
        description: {
            type: String,
            trim: true,
        },

        // Secret key for validating webhook authenticity
        // Used to verify requests actually come from the expected source
        secret: {
            type: String,
            required: true,
        },

        // Which workflow should be triggered when this webhook receives data
        workflowId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Workflow",
            required: true,
        },

        // Is this webhook active?
        isActive: {
            type: Boolean,
            default: true,
        },

        // Track how many times this webhook has been called
        callCount: {
            type: Number,
            default: 0,
        },

        // Last time this webhook was triggered
        lastTriggeredAt: {
            type: Date,
        },

        // Owner of this webhook (for multi-user systems)
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true, // Automatically adds createdAt and updatedAt
    }
);

// Index for faster lookups by webhookId
webhookSchema.index({ webhookId: 1 });

// Index for finding webhooks by workflow
webhookSchema.index({ workflowId: 1 });

module.exports = mongoose.model("Webhook", webhookSchema);
