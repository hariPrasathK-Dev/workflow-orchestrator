const Webhook = require("../models/Webhook");
const WorkflowExecution = require("../models/WorkflowExecution");
const QueueService = require("../services/queueService");
const crypto = require("crypto");

/**
 * 📚 LEARNING: Webhook Controller
 * 
 * Controllers handle HTTP requests and responses.
 * They coordinate between:
 * - Models (database)
 * - Services (business logic)
 * - Middleware (validation, auth)
 * 
 * Best practices:
 * - Keep controllers thin (delegate to services)
 * - Handle errors gracefully
 * - Return consistent response formats
 * - Use async/await for cleaner code
 */

class WebhookController {
    /**
     * 📥 Receive and process webhook events
     * POST /api/webhooks/:webhookId/receive
     * 
     * Flow:
     * 1. Validate webhook (done in middleware)
     * 2. Create execution record
     * 3. Publish to queue for background processing
     * 4. Return success immediately
     */
    static async receiveWebhook(req, res) {
        try {
            const { webhook, workflow } = req; // Attached by middleware
            const payload = req.body;

            console.log(`📨 Webhook received: ${webhook.name}`);

            // Create workflow execution record
            const execution = await WorkflowExecution.create({
                workflowId: workflow._id,
                webhookId: webhook._id,
                status: "pending",
                inputData: payload,
            });

            // Update webhook statistics
            webhook.callCount += 1;
            webhook.lastTriggeredAt = new Date();
            await webhook.save();

            // Publish to queue for background processing
            await QueueService.publishWorkflowExecution({
                executionId: execution._id,
                workflowId: workflow._id,
                webhookId: webhook._id,
                payload,
            });

            // Return success immediately (don't wait for workflow to complete)
            res.status(200).json({
                success: true,
                message: "Webhook received and queued for processing",
                executionId: execution._id,
            });
        } catch (error) {
            console.error("❌ Error receiving webhook:", error);
            res.status(500).json({
                success: false,
                message: "Error processing webhook",
                error: error.message,
            });
        }
    }

    /**
     * 📝 Create a new webhook
     * POST /api/webhooks
     * 
     * Body: { name, description, workflowId }
     */
    static async createWebhook(req, res) {
        try {
            const { name, description, workflowId } = req.body;

            // Generate unique webhook ID and secret
            const webhookId = crypto.randomBytes(16).toString("hex");
            const secret = crypto.randomBytes(32).toString("hex");

            // Create webhook
            const webhook = await Webhook.create({
                webhookId,
                name,
                description,
                secret,
                workflowId,
                createdBy: req.user?._id, // If you have auth
            });

            // Construct webhook URL
            const webhookUrl = `${req.protocol}://${req.get("host")}/api/webhooks/${webhookId}/receive`;

            res.status(201).json({
                success: true,
                message: "Webhook created successfully",
                webhook: {
                    id: webhook._id,
                    webhookId: webhook.webhookId,
                    name: webhook.name,
                    url: webhookUrl,
                    secret: webhook.secret, // Show secret only once
                },
            });
        } catch (error) {
            console.error("❌ Error creating webhook:", error);
            res.status(500).json({
                success: false,
                message: "Error creating webhook",
                error: error.message,
            });
        }
    }

    /**
     * 📋 List all webhooks
     * GET /api/webhooks
     */
    static async listWebhooks(req, res) {
        try {
            const webhooks = await Webhook.find()
                .populate("workflowId", "name description")
                .select("-secret") // Don't expose secrets
                .sort({ createdAt: -1 });

            res.status(200).json({
                success: true,
                count: webhooks.length,
                webhooks,
            });
        } catch (error) {
            console.error("❌ Error listing webhooks:", error);
            res.status(500).json({
                success: false,
                message: "Error fetching webhooks",
                error: error.message,
            });
        }
    }

    /**
     * 🔍 Get webhook by ID
     * GET /api/webhooks/:id
     */
    static async getWebhook(req, res) {
        try {
            const webhook = await Webhook.findById(req.params.id)
                .populate("workflowId", "name description steps")
                .select("-secret");

            if (!webhook) {
                return res.status(404).json({
                    success: false,
                    message: "Webhook not found",
                });
            }

            res.status(200).json({
                success: true,
                webhook,
            });
        } catch (error) {
            console.error("❌ Error fetching webhook:", error);
            res.status(500).json({
                success: false,
                message: "Error fetching webhook",
                error: error.message,
            });
        }
    }

    /**
     * 🗑️ Delete webhook
     * DELETE /api/webhooks/:id
     */
    static async deleteWebhook(req, res) {
        try {
            const webhook = await Webhook.findByIdAndDelete(req.params.id);

            if (!webhook) {
                return res.status(404).json({
                    success: false,
                    message: "Webhook not found",
                });
            }

            res.status(200).json({
                success: true,
                message: "Webhook deleted successfully",
            });
        } catch (error) {
            console.error("❌ Error deleting webhook:", error);
            res.status(500).json({
                success: false,
                message: "Error deleting webhook",
                error: error.message,
            });
        }
    }

    /**
     * 🔄 Toggle webhook active status
     * PATCH /api/webhooks/:id/toggle
     */
    static async toggleWebhook(req, res) {
        try {
            const webhook = await Webhook.findById(req.params.id);

            if (!webhook) {
                return res.status(404).json({
                    success: false,
                    message: "Webhook not found",
                });
            }

            webhook.isActive = !webhook.isActive;
            await webhook.save();

            res.status(200).json({
                success: true,
                message: `Webhook ${webhook.isActive ? "activated" : "deactivated"}`,
                webhook,
            });
        } catch (error) {
            console.error("❌ Error toggling webhook:", error);
            res.status(500).json({
                success: false,
                message: "Error toggling webhook",
                error: error.message,
            });
        }
    }
}

module.exports = WebhookController;
