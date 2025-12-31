require("dotenv").config();
const { connectDB } = require("../config/db");
const { connectRabbitMQ, getChannel, QUEUES } = require("../config/rabbitmq");
const WorkflowExecutor = require("../services/workflowExecutor");

/**
 * 📚 LEARNING: Workflow Worker Process
 * 
 * This is a separate Node.js process that runs independently from the main API.
 * 
 * Why a separate process?
 * 1. Scalability - Can run multiple workers on different machines
 * 2. Isolation - If worker crashes, API keeps running
 * 3. Resource Management - Heavy workflow execution doesn't block API requests
 * 
 * How it works:
 * 1. Connects to RabbitMQ
 * 2. Listens to 'workflow_execution' queue
 * 3. When message arrives, executes the workflow
 * 4. Acknowledges message after successful processing
 * 
 * Real-world analogy:
 * Think of this like a kitchen in a restaurant:
 * - Waiter (API) takes orders and gives to kitchen
 * - Chef (Worker) cooks the food
 * - Waiter doesn't wait for cooking, serves other customers
 */

console.log("🔧 Starting Workflow Worker...\n");

const startWorker = async () => {
  try {
    // Connect to MongoDB (to fetch workflow definitions and update execution logs)
    await connectDB();

    // Connect to RabbitMQ (to consume messages)
    await connectRabbitMQ();

    const channel = getChannel();

    console.log(`👂 Worker listening to queue: ${QUEUES.WORKFLOW_EXECUTION}\n`);

    // Consume messages from the workflow_execution queue
    channel.consume(
      QUEUES.WORKFLOW_EXECUTION,
      async (message) => {
        if (!message) return;

        try {
          // Parse the message content
          const messageContent = JSON.parse(message.content.toString());
          console.log("📨 Received workflow execution job:");
          console.log(JSON.stringify(messageContent, null, 2));

          /**
           * Message structure:
           * {
           *   type: "workflow_execution",
           *   data: {
           *     executionId: "...",
           *     workflowId: "...",
           *     webhookId: "...",
           *     inputData: { ... }
           *   }
           * }
           */

          const { executionId, workflowId, inputData } = messageContent.data;

          // Execute the workflow
          console.log(`\n⚙️ Executing workflow: ${workflowId}`);
          await WorkflowExecutor.execute(executionId, workflowId, inputData);

          // Acknowledge the message (remove from queue)
          // Only acknowledge AFTER successful processing
          channel.ack(message);
          console.log("✅ Workflow execution completed and acknowledged\n");
        } catch (error) {
          console.error("❌ Error processing workflow:", error.message);

          // Negative acknowledgment - message goes back to queue
          // false = don't requeue (send to dead letter queue if configured)
          channel.nack(message, false, false);
          console.log("⚠️ Message rejected and sent to dead letter queue\n");
        }
      },
      {
        // Don't auto-acknowledge - we'll do it manually after processing
        noAck: false,
      }
    );

    console.log("✅ Worker started successfully!");
    console.log("💡 Waiting for workflow execution jobs...\n");
  } catch (error) {
    console.error("❌ Failed to start worker:", error.message);
    process.exit(1);
  }
};

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("\n👋 SIGTERM received, shutting down worker gracefully...");
  const { closeRabbitMQ } = require("../config/rabbitmq");
  await closeRabbitMQ();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("\n👋 SIGINT received, shutting down worker gracefully...");
  const { closeRabbitMQ } = require("../config/rabbitmq");
  await closeRabbitMQ();
  process.exit(0);
});

// Start the worker
startWorker();