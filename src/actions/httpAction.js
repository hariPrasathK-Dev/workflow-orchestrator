const axios = require("axios");

/**
 * 📚 LEARNING: HTTP Action Handler
 * 
 * This action makes HTTP requests to external APIs.
 * 
 * How it works:
 * 1. Makes HTTP request (GET, POST, PUT, DELETE)
 * 2. Returns response data
 * 
 * Config structure:
 * {
 *   method: "POST",
 *   url: "https://api.example.com/endpoint",
 *   headers: { "Content-Type": "application/json" },
 *   body: { key: "value" }
 * }
 * 
 * Use cases:
 * - Call external APIs
 * - Send data to other services
 * - Trigger webhooks on other platforms
 * - Fetch data from APIs
 */

class HttpAction {
    static async execute(config, inputData) {
        try {
            const method = (config.method || "GET").toUpperCase();
            console.log(`🌐 Making ${method} request to: ${config.url}`);

            // Prepare request options
            const options = {
                method: method,
                url: config.url,
                headers: config.headers || {},
                timeout: config.timeout || 10000, // 10 seconds default
            };

            // Add body for POST, PUT, PATCH
            if (["POST", "PUT", "PATCH"].includes(method) && config.body) {
                options.data = config.body;
            }

            // Add query params for GET
            if (config.params) {
                options.params = config.params;
            }

            // Make the request
            const response = await axios(options);

            console.log(`✅ HTTP request successful: ${response.status} ${response.statusText}`);

            return {
                success: true,
                status: response.status,
                statusText: response.statusText,
                data: response.data,
                headers: response.headers,
            };
        } catch (error) {
            console.error(`❌ HTTP request failed: ${error.message}`);

            // Include response data if available (for debugging)
            const errorDetails = {
                message: error.message,
                status: error.response?.status,
                statusText: error.response?.statusText,
                data: error.response?.data,
            };

            throw new Error(`HTTP action failed: ${JSON.stringify(errorDetails)}`);
        }
    }
}

module.exports = HttpAction;
