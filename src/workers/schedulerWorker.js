require("dotenv").config();
const cron = require("node-cron");
const { connectDB } = require("../config/db");
const { connectRabbitMQ } = require("../config/rabbitmq");
const Workflow = require("../models/Workflow");
const QueueService = require("../services/queueService");
const WorkflowExecution = require("../models/WorkflowExecution");

/**
 * 📚 LEARNING: Scheduler Worker (Feature 3)
 * 
 * This worker runs scheduled workflows using cron expressions.
 * 
 * How it works:
 * 1. Connects to MongoDB and RabbitMQ
 * 2. Finds all workflows with schedule triggers
 * 3. Creates cron jobs for each workflow
 * 4. When cron fires, publishes workflow to queue
 * 5. Regular worker picks up and executes
 * 
 * Cron Expression Format:
 * Minute Hour Day Month DayOfWeek
 * 
 * Examples:
 * "0 9 * * *"     - Every day at 9 AM
 * "*/15 * * * * "  - Every 15 minutes
    * "0 0 * * 0" - Every Sunday at midnight
        * "0 */6 * * *" - Every 6 hours
            */

console.log("⏰ Starting Scheduler Worker...\n");

const startScheduler = async () => {
    try {
        // Connect to MongoDB
        await connectDB();

        // Connect to RabbitMQ
        await connectRabbitMQ();

        console.log("🔍 Finding scheduled workflows...\n");

        // Find all workflows with schedule triggers
        const scheduledWorkflows = await Workflow.find({
            "trigger.type": "schedule",
            isActive: true,
        });

        if (scheduledWorkflows.length === 0) {
            console.log("📭 No scheduled workflows found.");
            console.log("💡 Create a workflow with trigger.type = 'schedule' and trigger.cron = '<cron expression>'\n");
            return;
        }

        console.log(`📅 Found ${scheduledWorkflows.length} scheduled workflow(s):\n`);

        // Create cron job for each workflow
        scheduledWorkflows.forEach((workflow) => {
            const cronExpression = workflow.trigger.cron;

            // Validate cron expression
            if (!cron.validate(cronExpression)) {
                console.error(`❌ Invalid cron expression for workflow "${workflow.name}": ${cronExpression}`);
                return;
            }

            console.log(`⏰ Scheduled: "${workflow.name}"`);
            console.log(`   Cron: ${cronExpression}`);
            console.log(`   Next run: ${getNextRunTime(cronExpression)}\n`);

            // Create cron job
            cron.schedule(cronExpression, async () => {
                try {
                    console.log(`\n🔔 Cron triggered: "${workflow.name}" at ${new Date().toLocaleString()}`);

                    // Create execution record
                    const execution = await WorkflowExecution.create({
                        workflowId: workflow._id,
                        trigger: {
                            type: "schedule",
                            cron: cronExpression,
                        },
                        status: "pending",
                        inputData: {
                            scheduledAt: new Date().toISOString(),
                            workflowName: workflow.name,
                        },
                    });

                    console.log(`📝 Created execution: ${execution._id}`);

                    // Publish to queue for worker to execute
                    await QueueService.publishWorkflowExecution({
                        executionId: execution._id.toString(),
                        workflowId: workflow._id.toString(),
                        inputData: execution.inputData,
                    });

                    console.log(`📤 Published to queue for execution\n`);
                } catch (error) {
                    console.error(`❌ Error scheduling workflow "${workflow.name}":`, error.message);
                }
            });
        });

        console.log("✅ Scheduler started successfully!");
        console.log("💡 Scheduled workflows will run at their configured times\n");
    } catch (error) {
        console.error("❌ Failed to start scheduler:", error.message);
        process.exit(1);
    }
};

/**
 * Get next run time for a cron expression (for display purposes)
 */
function getNextRunTime(cronExpression) {
    // Simple approximation - in production, use a library like cron-parser
    const parts = cronExpression.split(' ');

    if (parts[0] === '0' && parts[1] !== '*') {
        // Hourly at specific minute
        return `Every hour at ${parts[1]}:00`;
    } else if (parts[0] === '0' && parts[1] === '0') {
        // Daily
        return `Every day at midnight`;
    } else if (parts[0].startsWith('*/')) {
        // Every X minutes
        const minutes = parts[0].substring(2);
        return `Every ${minutes} minutes`;
    }

    return "See cron expression";
}

// Graceful shutdown
process.on("SIGTERM", async () => {
    console.log("\n👋 SIGTERM received, shutting down scheduler...");
    const { closeRabbitMQ } = require("../config/rabbitmq");
    await closeRabbitMQ();
    process.exit(0);
});

process.on("SIGINT", async () => {
    console.log("\n👋 SIGINT received, shutting down scheduler...");
    const { closeRabbitMQ } = require("../config/rabbitmq");
    await closeRabbitMQ();
    process.exit(0);
});

// Start the scheduler
startScheduler();
