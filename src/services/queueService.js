const { getChannel, QUEUES } = require("../config/rabbitmq");

/**
 * 📚 LEARNING: Queue Service
 * 
 * This service publishes messages to RabbitMQ queues.
 * 
 * Why use a queue?
 * - Asynchronous processing: Don't make users wait
 * - Reliability: Messages persist even if workers are down
 * - Scalability: Add more workers to handle load
 * - Decoupling: Webhook receiver doesn't need to know about workflow execution
 * 
 * Flow:
 * 1. Webhook receives request
 * 2. Validate and save to DB
 * 3. Publish message to queue
 * 4. Return success immediately (fast!)
 * 5. Worker picks up message and processes workflow (background)
 */

class QueueService {
    /**
     * Publish a message to a specific queue
     * @param {string} queueName - Name of the queue
     * @param {object} message - Data to send
     * @param {object} options - Additional options (priority, delay, etc.)
     */
    static async publishToQueue(queueName, message, options = {}) {
        try {
            const channel = getChannel();

            // Convert message to Buffer (RabbitMQ requires binary data)
            const messageBuffer = Buffer.from(JSON.stringify(message));

            // Publish options
            const publishOptions = {
                persistent: true, // Message survives broker restart
                ...options,
            };

            // Send message to queue
            const sent = channel.sendToQueue(queueName, messageBuffer, publishOptions);

            if (sent) {
                console.log(`📤 Message published to queue: ${queueName}`);
                return true;
            } else {
                console.warn(`⚠️ Queue ${queueName} is full, message buffered`);
                return false;
            }
        } catch (error) {
            console.error(`❌ Error publishing to queue ${queueName}:`, error.message);
            throw error;
        }
    }

    /**
     * Publish webhook event to processing queue
     * @param {object} webhookData - Webhook event data
     */
    static async publishWebhookEvent(webhookData) {
        return this.publishToQueue(QUEUES.WEBHOOK_EVENTS, {
            type: "webhook_received",
            data: webhookData,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Publish workflow execution job
     * @param {object} executionData - Workflow execution data
     */
    static async publishWorkflowExecution(executionData) {
        return this.publishToQueue(QUEUES.WORKFLOW_EXECUTION, {
            type: "workflow_execution",
            data: executionData,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Publish email action job
     * @param {object} emailData - Email configuration
     */
    static async publishEmailAction(emailData) {
        return this.publishToQueue(QUEUES.EMAIL_ACTIONS, {
            type: "send_email",
            data: emailData,
            timestamp: new Date().toISOString(),
        });
    }

    /**
     * Publish HTTP action job
     * @param {object} httpData - HTTP request configuration
     */
    static async publishHttpAction(httpData) {
        return this.publishToQueue(QUEUES.HTTP_ACTIONS, {
            type: "http_request",
            data: httpData,
            timestamp: new Date().toISOString(),
        });
    }
}

module.exports = QueueService;
