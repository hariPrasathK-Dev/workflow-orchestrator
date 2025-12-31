const amqp = require("amqplib");

/**
 * 📚 LEARNING: RabbitMQ Configuration
 * 
 * RabbitMQ is a message broker that enables asynchronous communication.
 * 
 * Key Concepts:
 * 1. Producer - Sends messages to a queue
 * 2. Consumer - Receives and processes messages from a queue
 * 3. Queue - Stores messages until they're processed
 * 4. Exchange - Routes messages to appropriate queues
 * 
 * Why RabbitMQ?
 * - Decouples services (webhook receiver doesn't wait for workflow execution)
 * - Reliable message delivery (messages persist even if consumer is down)
 * - Load balancing (multiple workers can process from same queue)
 * - Retry mechanism (failed jobs can be retried automatically)
 * 
 * Real-world analogy:
 * Think of it like a post office:
 * - You (producer) drop a letter (message) in a mailbox (queue)
 * - Postal worker (consumer) picks it up and delivers it
 * - You don't wait for delivery; you continue with your day
 */

let connection = null;
let channel = null;

// Queue names used in our application
const QUEUES = {
    WEBHOOK_EVENTS: "webhook_events",      // Incoming webhook events
    WORKFLOW_EXECUTION: "workflow_execution", // Workflow execution jobs
    EMAIL_ACTIONS: "email_actions",        // Email sending jobs
    HTTP_ACTIONS: "http_actions",          // HTTP request jobs
};

const connectRabbitMQ = async () => {
    try {
        const rabbitmqUrl = process.env.RABBITMQ_URL;

        if (!rabbitmqUrl) {
            throw new Error("RABBITMQ_URL is not defined in .env file");
        }

        // Connection options for RabbitMQ
        const connectionOptions = {
            heartbeat: 60, // Send heartbeat every 60 seconds
            timeout: 10000, // Connection timeout 10 seconds
        };

        // Connect to RabbitMQ server with options
        connection = await amqp.connect(rabbitmqUrl, connectionOptions);

        console.log("✅ RabbitMQ Connected");

        // Create a channel for communication
        channel = await connection.createChannel();
        console.log("📡 RabbitMQ Channel Created");

        // Declare all queues (creates them if they don't exist)
        // durable: true means messages survive broker restart
        for (const queueName of Object.values(QUEUES)) {
            await channel.assertQueue(queueName, {
                durable: true, // Queue survives broker restart
            });
            console.log(`📬 Queue declared: ${queueName}`);
        }

        // Handle connection errors
        connection.on("error", (err) => {
            console.error("❌ RabbitMQ Connection Error:", err.message);
        });

        connection.on("close", () => {
            console.log("⚠️ RabbitMQ Connection Closed");
        });

        return { connection, channel };
    } catch (error) {
        console.error("❌ RabbitMQ Setup Error:", error.message);

        // Provide helpful error messages
        if (error.message.includes("ENOTFOUND") && error.message.includes("railway.internal")) {
            console.error("💡 You're using PRIVATE URL - that only works inside Railway");
            console.error("💡 For local development, use the PUBLIC URL from Railway");
            console.error("💡 Go to Railway → RabbitMQ service → Variables → Look for RABBITMQ_URL (public)");
        } else if (error.message.includes("ECONNREFUSED")) {
            console.error("💡 Tip: Check if RabbitMQ instance is running on Railway");
        } else if (error.message.includes("ENOTFOUND")) {
            console.error("💡 Tip: Check RABBITMQ_URL format - should start with amqp:// or amqps://");
        } else if (error.message.includes("authentication")) {
            console.error("💡 Tip: Check username/password in RABBITMQ_URL");
        }

        throw error;
    }
};

// Get the RabbitMQ channel
const getChannel = () => {
    if (!channel) {
        throw new Error("RabbitMQ channel not initialized. Call connectRabbitMQ() first.");
    }
    return channel;
};

// Graceful shutdown
const closeRabbitMQ = async () => {
    try {
        if (channel) await channel.close();
        if (connection) await connection.close();
        console.log("👋 RabbitMQ Connection Closed Gracefully");
    } catch (error) {
        console.error("❌ Error closing RabbitMQ:", error.message);
    }
};

module.exports = {
    connectRabbitMQ,
    getChannel,
    closeRabbitMQ,
    QUEUES,
};
