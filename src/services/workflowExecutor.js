const Workflow = require("../models/Workflow");
const WorkflowExecution = require("../models/WorkflowExecution");
const actions = require("../actions");

/**
 * 📚 LEARNING: Workflow Executor Service
 * 
 * This service is responsible for executing workflows step-by-step.
 * 
 * Execution Flow:
 * 1. Fetch workflow definition from database
 * 2. Update execution status to "running"
 * 3. Loop through each step in the workflow
 * 4. For each step:
 *    a. Get the appropriate action handler (email, http, etc.)
 *    b. Substitute variables in config ({{data.email}} → actual value)
 *    c. Execute the action
 *    d. Store the result
 * 5. Update execution status to "completed" or "failed"
 * 
 * Variable Substitution Example:
 * Config: { to: "{{data.email}}", subject: "Welcome {{data.name}}" }
 * Data: { email: "john@example.com", name: "John" }
 * Result: { to: "john@example.com", subject: "Welcome John" }
 */

class WorkflowExecutor {
    /**
     * Execute a workflow
     * @param {string} executionId - WorkflowExecution document ID
     * @param {string} workflowId - Workflow document ID
     * @param {object} inputData - Data from webhook trigger
     */
    static async execute(executionId, workflowId, inputData) {
        try {
            console.log(`\n🔍 Fetching workflow: ${workflowId}`);

            // Fetch workflow definition
            const workflow = await Workflow.findById(workflowId);
            if (!workflow) {
                throw new Error(`Workflow not found: ${workflowId}`);
            }

            console.log(`📋 Workflow: ${workflow.name}`);
            console.log(`📝 Steps to execute: ${workflow.steps.length}`);

            // Update execution status to "running"
            await WorkflowExecution.findByIdAndUpdate(executionId, {
                status: "running",
                startedAt: new Date(),
            });

            const stepResults = [];

            // Execute each step sequentially
            for (let i = 0; i < workflow.steps.length; i++) {
                const step = workflow.steps[i];
                console.log(`\n⚙️ Executing Step ${i + 1}/${workflow.steps.length}: ${step.name}`);
                console.log(`Type: ${step.type}`);

                try {
                    // Get the action handler for this step type
                    const ActionHandler = actions[step.type];
                    if (!ActionHandler) {
                        throw new Error(`Unknown action type: ${step.type}`);
                    }

                    // Substitute variables in step config
                    // Example: {{data.email}} → "user@example.com"
                    const processedConfig = this.substituteVariables(step.config, inputData);
                    console.log(`Config: ${JSON.stringify(processedConfig, null, 2)}`);

                    // Execute the action
                    const result = await ActionHandler.execute(processedConfig, inputData);

                    // Store step result
                    stepResults.push({
                        stepName: step.name,
                        stepType: step.type,
                        status: "success",
                        output: result,
                        executedAt: new Date(),
                    });

                    console.log(`✅ Step completed successfully`);
                } catch (stepError) {
                    console.error(`❌ Step failed: ${stepError.message}`);

                    // Store step failure
                    stepResults.push({
                        stepName: step.name,
                        stepType: step.type,
                        status: "failed",
                        error: stepError.message,
                        executedAt: new Date(),
                    });

                    // Stop execution on first failure
                    throw new Error(`Step "${step.name}" failed: ${stepError.message}`);
                }
            }

            // All steps completed successfully
            await WorkflowExecution.findByIdAndUpdate(executionId, {
                status: "completed",
                completedAt: new Date(),
                stepResults: stepResults,
            });

            console.log(`\n✅ Workflow execution completed successfully!`);
            return { success: true, stepResults };
        } catch (error) {
            console.error(`\n❌ Workflow execution failed:`, error.message);

            // Update execution status to "failed"
            await WorkflowExecution.findByIdAndUpdate(executionId, {
                status: "failed",
                completedAt: new Date(),
                error: error.message,
                stepResults: stepResults.length > 0 ? stepResults : undefined,
            });

            throw error;
        }
    }

    /**
     * Substitute variables in config object
     * Replaces {{data.field}} with actual values from inputData
     * 
     * @param {object} config - Step configuration with variables
     * @param {object} inputData - Data from webhook
     * @returns {object} - Config with substituted values
     */
    static substituteVariables(config, inputData) {
        const configString = JSON.stringify(config);

        // Replace all {{data.field}} patterns
        const substituted = configString.replace(/\{\{data\.(\w+)\}\}/g, (match, field) => {
            const value = inputData[field];
            if (value === undefined) {
                console.warn(`⚠️ Variable not found: ${match}`);
                return match; // Keep original if not found
            }
            return typeof value === "string" ? value : JSON.stringify(value);
        });

        return JSON.parse(substituted);
    }
}

module.exports = WorkflowExecutor;
