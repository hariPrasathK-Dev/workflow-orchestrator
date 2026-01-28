const Workflow = require("../models/Workflow");
const WorkflowExecution = require("../models/WorkflowExecution");
const actions = require("../actions");

/**
 * 📚 LEARNING: Workflow Executor Service (with Retry Logic - Feature 4)
 * 
 * This service is responsible for executing workflows step-by-step with automatic retries.
 * 
 * Execution Flow:
 * 1. Fetch workflow definition from database
 * 2. Update execution status to "running"
 * 3. Loop through each step in the workflow
 * 4. For each step:
 *    a. Check if condition is met (Feature 3)
 *    b. Get the appropriate action handler
 *    c. Substitute variables in config
 *    d. Execute with retry logic (Feature 4 - NEW!)
 *    e. Store the result with retry info
 * 5. Update execution status to "completed" or "failed"
 * 
 * Retry Logic (Feature 4):
 * - Failed steps automatically retry (default: 3 attempts)
 * - Exponential backoff between retries (1s, 2s, 4s, 8s...)
 * - Track all retry attempts in execution log
 * - Only permanent failures after all retries
 */

class WorkflowExecutor {
    /**
     * Execute a workflow
     * @param {string} executionId - WorkflowExecution document ID
     * @param {string} workflowId - Workflow document ID
     * @param {object} inputData - Data from webhook trigger
     */
    static async execute(executionId, workflowId, inputData) {
        const stepResults = [];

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

            // Execute each step sequentially
            for (let i = 0; i < workflow.steps.length; i++) {
                const step = workflow.steps[i];
                console.log(`\n⚙️ Executing Step ${i + 1}/${workflow.steps.length}: ${step.name}`);
                console.log(`   Type: ${step.type}`);

                // Check if step has a condition (Feature 3)
                if (step.condition) {
                    const conditionMet = this.evaluateCondition(step.condition, inputData);
                    console.log(`   🔍 Condition: ${JSON.stringify(step.condition)}`);
                    console.log(`   ${conditionMet ? '✅' : '❌'} Condition ${conditionMet ? 'met' : 'not met'}`);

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
                        continue;
                    }
                }

                // Execute step with retry logic (Feature 4)
                const maxRetries = step.retryConfig?.maxRetries || 3;
                const retryHistory = [];
                let stepSuccess = false;
                let lastError = null;
                let result = null;

                for (let attempt = 1; attempt <= maxRetries; attempt++) {
                    try {
                        if (attempt > 1) {
                            // Exponential backoff: 1s, 2s, 4s, 8s...
                            const delay = Math.pow(2, attempt - 1) * 1000;
                            console.log(`   ⏳ Retry attempt ${attempt}/${maxRetries} after ${delay}ms delay...`);
                            await this.sleep(delay);
                        }

                        // Get the action handler for this step type
                        const ActionHandler = actions[step.type];
                        if (!ActionHandler) {
                            throw new Error(`Unknown action type: ${step.type}`);
                        }

                        // Substitute variables in step config
                        const processedConfig = this.substituteVariables(step.config, inputData);
                        if (attempt === 1) {
                            console.log(`   Config:`, JSON.stringify(processedConfig, null, 2));
                        }

                        // Execute the action
                        result = await ActionHandler.execute(processedConfig, inputData);

                        stepSuccess = true;
                        console.log(`   ✅ Step completed successfully${attempt > 1 ? ` (after ${attempt} attempts)` : ''}`);
                        break; // Success - exit retry loop

                    } catch (stepError) {
                        lastError = stepError;

                        // Track retry attempt
                        retryHistory.push({
                            attemptNumber: attempt,
                            error: stepError.message,
                            timestamp: new Date(),
                        });

                        console.error(`   ❌ Attempt ${attempt}/${maxRetries} failed:`, stepError.message);

                        // If this was the last attempt, don't retry
                        if (attempt === maxRetries) {
                            console.error(`   💥 All ${maxRetries} attempts failed`);
                        }
                    }
                }

                // Store step result
                if (stepSuccess) {
                    stepResults.push({
                        stepName: step.name,
                        stepType: step.type,
                        status: "success",
                        output: result,
                        attempts: retryHistory.length + 1,
                        retries: retryHistory.length > 0 ? retryHistory : undefined,
                        executedAt: new Date(),
                    });
                } else {
                    // All retries failed
                    stepResults.push({
                        stepName: step.name,
                        stepType: step.type,
                        status: "failed",
                        error: lastError.message,
                        attempts: maxRetries,
                        retries: retryHistory,
                        executedAt: new Date(),
                    });

                    // Stop execution on permanent failure
                    throw new Error(`Step "${step.name}" failed after ${maxRetries} attempts: ${lastError.message}`);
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
     * Sleep utility for exponential backoff
     * @param {number} ms - Milliseconds to sleep
     */
    static sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Evaluate a condition against input data (Feature 3)
     */
    static evaluateCondition(condition, inputData) {
        const { field, operator, value } = condition;
        const fieldValue = this.getNestedValue(inputData, field.replace('data.', ''));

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
                console.warn(`   ⚠️ Unknown operator: ${operator}`);
                return false;
        }
    }

    /**
     * Get nested value from object using dot notation
     */
    static getNestedValue(obj, path) {
        return path.split('.').reduce((current, key) => current?.[key], obj);
    }

    /**
     * Substitute variables in config object
     */
    static substituteVariables(config, inputData) {
        const configString = JSON.stringify(config);

        const substituted = configString.replace(/\{\{data\.(\w+)\}\}/g, (match, field) => {
            const value = inputData[field];
            if (value === undefined) {
                console.warn(`   ⚠️ Variable not found: ${match}`);
                return match;
            }
            return typeof value === "string" ? value : JSON.stringify(value);
        });

        return JSON.parse(substituted);
    }
}

module.exports = WorkflowExecutor;
