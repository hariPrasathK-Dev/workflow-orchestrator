/**
 * 📚 LEARNING: Action Registry (Factory Pattern)
 * 
 * This file exports all available action handlers.
 * 
 * Why use a registry?
 * 1. Easy to add new actions - just require and export
 * 2. Clean lookup - actions["email"] gets EmailAction
 * 3. Centralized - all actions in one place
 * 
 * How to add a new action:
 * 1. Create new file: src/actions/newAction.js
 * 2. Implement execute() method
 * 3. Add to this registry: newAction: require("./newAction")
 * 
 * Example usage:
 * const ActionHandler = actions[step.type]; // "email" → EmailAction
 * await ActionHandler.execute(config, data);
 */

module.exports = {
    email: require("./emailAction"),
    http: require("./httpAction"),
    transform: require("./transformAction"), // Feature 3
    // Easy to add more actions here:
    // slack: require("./slackAction"),
    // database: require("./databaseAction"),
    // delay: require("./delayAction"),
};
