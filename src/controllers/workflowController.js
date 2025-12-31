const Workflow = require("../models/Workflow");

/**
 * 📚 LEARNING: Workflow Controller
 * 
 * This controller manages workflow definitions (CRUD operations).
 * Workflows define what actions to take when triggered.
 */

class WorkflowController {
    /**
     * Create a new workflow
     * POST /api/workflows
     */
    static async createWorkflow(req, res) {
        try {
            const { name, description, trigger, steps } = req.body;

            // Validate steps have proper order
            const orderedSteps = steps.map((step, index) => ({
                ...step,
                order: index + 1,
            }));

            const workflow = await Workflow.create({
                name,
                description,
                trigger,
                steps: orderedSteps,
                createdBy: req.user?._id,
            });

            res.status(201).json({
                success: true,
                message: "Workflow created successfully",
                workflow,
            });
        } catch (error) {
            console.error("❌ Error creating workflow:", error);
            res.status(500).json({
                success: false,
                message: "Error creating workflow",
                error: error.message,
            });
        }
    }

    /**
     * Get all workflows
     * GET /api/workflows
     */
    static async listWorkflows(req, res) {
        try {
            const workflows = await Workflow.find().sort({ createdAt: -1 });

            res.status(200).json({
                success: true,
                count: workflows.length,
                workflows,
            });
        } catch (error) {
            console.error("❌ Error listing workflows:", error);
            res.status(500).json({
                success: false,
                message: "Error fetching workflows",
                error: error.message,
            });
        }
    }

    /**
     * Get workflow by ID
     * GET /api/workflows/:id
     */
    static async getWorkflow(req, res) {
        try {
            const workflow = await Workflow.findById(req.params.id);

            if (!workflow) {
                return res.status(404).json({
                    success: false,
                    message: "Workflow not found",
                });
            }

            res.status(200).json({
                success: true,
                workflow,
            });
        } catch (error) {
            console.error("❌ Error fetching workflow:", error);
            res.status(500).json({
                success: false,
                message: "Error fetching workflow",
                error: error.message,
            });
        }
    }

    /**
     * Update workflow
     * PUT /api/workflows/:id
     */
    static async updateWorkflow(req, res) {
        try {
            const workflow = await Workflow.findByIdAndUpdate(
                req.params.id,
                req.body,
                { new: true, runValidators: true }
            );

            if (!workflow) {
                return res.status(404).json({
                    success: false,
                    message: "Workflow not found",
                });
            }

            res.status(200).json({
                success: true,
                message: "Workflow updated successfully",
                workflow,
            });
        } catch (error) {
            console.error("❌ Error updating workflow:", error);
            res.status(500).json({
                success: false,
                message: "Error updating workflow",
                error: error.message,
            });
        }
    }

    /**
     * Delete workflow
     * DELETE /api/workflows/:id
     */
    static async deleteWorkflow(req, res) {
        try {
            const workflow = await Workflow.findByIdAndDelete(req.params.id);

            if (!workflow) {
                return res.status(404).json({
                    success: false,
                    message: "Workflow not found",
                });
            }

            res.status(200).json({
                success: true,
                message: "Workflow deleted successfully",
            });
        } catch (error) {
            console.error("❌ Error deleting workflow:", error);
            res.status(500).json({
                success: false,
                message: "Error deleting workflow",
                error: error.message,
            });
        }
    }
}

module.exports = WorkflowController;
