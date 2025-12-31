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
 *    a. Check if condition is met (NEW in Feature 3!)
 *    b. Get the appropriate action handler (email, http, etc.)
 *    c. Substitute variables in config ({{data.email}} → actual value)
 *    d. Execute the action
 *    e. Store the result
 * 5. Update execution status to "completed" or "failed"
 * 
 * Variable Substitution Example:
 * Config: { to: "{{data.email}}", subject: "Welcome {{data.name}}" }
 * Data: { email: "john@example.com", name: "John" }
 * Result: { to: "john@example.com", subject: "Welcome John" }
 * 
 * Conditional Execution Example (Feature 3):
 * Step: {
 *   name: "VIP Email",
 *   condition: { field: "data.orderTotal", operator: ">", value: 100 },
 *   ...
 * }
 * Only executes if orderTotal > 100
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

                // Check if step has a condition (Feature 3)
                if (step.condition) {
                    const conditionMet = this.evaluateCondition(step.condition, inputData);
                    console.log(`🔍 Condition: ${JSON.stringify(step.condition)}`);
                    console.log(`${conditionMet ? '✅' : '❌'} Condition ${conditionMet ? 'met' : 'not met'}`);

                    if (!conditionMet) {
                        // Skip this step
                        stepResults.push({
                            stepName: step.name,
                            stepType: step.type,
                            status: "skipped",
                            reason: "Condition not met",
                            condition: step.condition,
                            executedAt: new Date(),
                        });
                        console.log(`   ⏭️ Step skipped\n`);
                        continue; // Skip to next step
                    }
                }

                try {
                    // Get the action handler for this step type
                    const ActionHandler = actions[step.type];
                    if (!ActionHandler) {
                        throw new Error(`Unknown action type: ${step.type}`);
                    }

                    // Substitute variables in step config
                    const processedConfig = this.substituteVariables(step.config, inputData);
                    console.log(`   Config:`, JSON.stringify(processedConfig, null, 2));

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

                    console.log(`   ✅ Step completed successfully`);
                } catch (stepError) {
                    console.error(`   ❌ Step failed:`, stepError.message);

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
     * Evaluate a condition against input data (Feature 3)
     * 
     * @param {object} condition - { field, operator, value }
     * @param {object} inputData - Data to check against
     * @returns {boolean} - True if condition is met
     */
    static evaluateCondition(condition, inputData) {
        const { field, operator, value } = condition;

        // Extract field value from inputData
        // Supports nested fields: "data.user.email"
        const fieldValue = this.getNestedValue(inputData, field.replace('data.', ''));

        // Evaluate based on operator
        switch (operator) {
            case '==':
            case 'equals':
                return fieldValue == value;

            case '!=':
            case 'notEquals':
                return fieldValue != value;

            case '>':
            case 'greaterThan':
                return Number(fieldValue) > Number(value);

            case '>=':
            case 'greaterThanOrEqual':
                return Number(fieldValue) >= Number(value);

            case '<':
            case 'lessThan':
                return Number(fieldValue) < Number(value);

            case '<=':
            case 'lessThanOrEqual':
                return Number(fieldValue) <= Number(value);

            case 'contains':
                return String(fieldValue).includes(String(value));

            case 'notContains':
                return !String(fieldValue).includes(String(value));

            case 'startsWith':
                return String(fieldValue).startsWith(String(value));

            case 'endsWith':
                return String(fieldValue).endsWith(String(value));

            case 'exists':
                return fieldValue !== undefined && fieldValue !== null;

            case 'notExists':
                return fieldValue === undefined || fieldValue === null;

            default:
                console.warn(`⚠️ Unknown operator: ${operator}`);
                return false;
        }
    }

    /**
     * Get nested value from object using dot notation
     * Example: getNestedValue({ user: { email: "test@example.com" } }, "user.email")
     * Returns: "test@example.com"
     */
    static getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => current?.[key], obj);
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
