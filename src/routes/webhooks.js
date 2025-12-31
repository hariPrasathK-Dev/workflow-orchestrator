const express = require("express");
const router = express.Router();
const WebhookController = require("../controllers/webhookController");
const validateWebhook = require("../middleware/validateWebhook");

/**
 * 📚 LEARNING: Express Routes
 * 
 * Routes define the API endpoints and map them to controller methods.
 * 
 * Route structure:
 * METHOD /path → middleware → controller
 * 
 * Middleware order matters:
 * 1. Global middleware (express.json, cors, etc.)
 * 2. Route-specific middleware (auth, validation)
 * 3. Controller (handles request)
 */

// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

/**
 * @route   POST /api/webhooks/:webhookId/receive
 * @desc    Receive webhook events from external services
 * @access  Public (but validated via signature)
 * 
 * This is the main endpoint that external services call.
 * Example: https://your-domain.com/api/webhooks/abc123def456/receive
 */
router.post(
    "/:webhookId/receive",
    validateWebhook, // Validates webhook exists and signature is correct
    WebhookController.receiveWebhook
);

// ============================================
// PROTECTED ROUTES (Require authentication)
// ============================================
// Note: Add your auth middleware here when you implement authentication
// Example: router.use(protect); // All routes below require auth

/**
 * @route   POST /api/webhooks
 * @desc    Create a new webhook
 * @access  Private
 */
router.post("/", WebhookController.createWebhook);

/**
 * @route   GET /api/webhooks
 * @desc    Get all webhooks
 * @access  Private
 */
router.get("/", WebhookController.listWebhooks);

/**
 * @route   GET /api/webhooks/:id
 * @desc    Get webhook by ID
 * @access  Private
 */
router.get("/:id", WebhookController.getWebhook);

/**
 * @route   DELETE /api/webhooks/:id
 * @desc    Delete a webhook
 * @access  Private
 */
router.delete("/:id", WebhookController.deleteWebhook);

/**
 * @route   PATCH /api/webhooks/:id/toggle
 * @desc    Toggle webhook active status
 * @access  Private
 */
router.patch("/:id/toggle", WebhookController.toggleWebhook);

module.exports = router;
