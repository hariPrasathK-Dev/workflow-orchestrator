const Redis = require("ioredis");

/**
 * 📚 LEARNING: Redis Configuration
 * 
 * Redis is an in-memory data store used for:
 * 1. Caching - Store frequently accessed data for fast retrieval
 * 2. Session Management - Store user sessions
 * 3. Workflow State - Track execution state of workflows
 * 4. Pub/Sub - Real-time messaging between services
 * 
 * Why Redis?
 * - Extremely fast (data stored in RAM)
 * - Supports complex data structures (strings, lists, sets, hashes)
 * - Built-in expiration for automatic cleanup
 */

let redisClient = null;

const connectRedis = () => {
    try {
        // Local Redis (Docker)
        redisClient = new Redis({
            host: 'localhost',
            port: 6379,
        });

        // Event listeners for connection status
        redisClient.on("connect", () => {
            console.log("✅ Redis Connected");
        });

        redisClient.on("error", (err) => {
            console.error("❌ Redis Connection Error:", err.message);
        });

        redisClient.on("ready", () => {
            console.log("🚀 Redis Ready to accept commands");
        });

        return redisClient;
    } catch (error) {
        console.error("❌ Redis Setup Error:", error.message);
        return null;
    }
};

// Get the Redis client instance
const getRedisClient = () => {
    if (!redisClient) {
        throw new Error("Redis client not initialized. Call connectRedis() first.");
    }
    return redisClient;
};

module.exports = { connectRedis, getRedisClient };
