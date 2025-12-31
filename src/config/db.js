const mongoose = require("mongoose");

/**
 * 📚 LEARNING: Database Connection
 * 
 * This module handles MongoDB connection using Mongoose.
 * - We use async/await for cleaner asynchronous code
 * - Error handling ensures we know if connection fails
 * - Connection options optimize performance and compatibility
 */

const connectDB = async () => {
    try {
        // Connect to MongoDB using the URI from environment variables
        const conn = await mongoose.connect(process.env.MONGO_URI, {
            // These options ensure compatibility and optimal performance
            // useNewUrlParser: true,    // No longer needed in Mongoose 6+
            // useUnifiedTopology: true, // No longer needed in Mongoose 6+
        });

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
        console.log(`📊 Database: ${conn.connection.name}`);
    } catch (error) {
        console.error(`❌ MongoDB Connection Error: ${error.message}`);
        // Exit process with failure code if DB connection fails
        process.exit(1);
    }
};

module.exports = { connectDB };
