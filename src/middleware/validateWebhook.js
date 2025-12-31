const crypto = require("crypto");

/**
 * 📚 LEARNING: Webhook Validation Middleware
 * 
 * Security is critical for webhooks! Anyone could send fake requests.
 * 
 * How we validate:
 * 1. Check if webhook exists and is active
 * 2. Verify signature using HMAC (Hash-based Message Authentication Code)
 * 3. Prevent replay attacks (optional: check timestamp)
 * 
 * HMAC Signature Process:
 * - Sender creates hash of payload using secret key
 * - Sends hash in header (X-Webhook-Signature)
 * - We recreate hash using same secret
 * - If hashes match, request is authentic
 * 
 * Real-world example:
 * GitHub, Stripe, Shopify all use this method to verify webhooks
 */

const Webhook = require("../models/Webhook");

const validateWebhook = async (req, res, next) => {
    try {
        // Get webhook ID from URL parameters
        const { webhookId } = req.params;

        // Find webhook in database
        const webhook = await Webhook.findOne({ webhookId }).populate("workflowId");

        // Check if webhook exists
        if (!webhook) {
            return res.status(404).json({
                success: false,
                message: "Webhook not found",
            });
        }

        // Check if webhook is active
        if (!webhook.isActive) {
            return res.status(403).json({
                success: false,
                message: "Webhook is inactive",
            });
        }

        // Verify signature (if provided)
        const signature = req.headers["x-webhook-signature"];

        if (signature) {
            // Create HMAC hash of request body using webhook secret
            const expectedSignature = crypto
                .createHmac("sha256", webhook.secret)
                .update(JSON.stringify(req.body))
                .digest("hex");

            // Compare signatures (timing-safe comparison to prevent timing attacks)
            if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid webhook signature",
                });
            }
        }

        // Attach webhook and workflow to request for use in controller
        req.webhook = webhook;
        req.workflow = webhook.workflowId;

        next();
    } catch (error) {
        console.error("❌ Webhook validation error:", error);
        return res.status(500).json({
            success: false,
            message: "Error validating webhook",
            error: error.message,
        });
    }
};

module.exports = validateWebhook;
