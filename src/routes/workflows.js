const express = require("express");
const router = express.Router();
const WorkflowController = require("../controllers/workflowController");

/**
 * Workflow Routes
 * All routes require authentication (add auth middleware when implemented)
 */

router.post("/", WorkflowController.createWorkflow);
router.get("/", WorkflowController.listWorkflows);
router.get("/:id", WorkflowController.getWorkflow);
router.put("/:id", WorkflowController.updateWorkflow);
router.delete("/:id", WorkflowController.deleteWorkflow);

module.exports = router;
