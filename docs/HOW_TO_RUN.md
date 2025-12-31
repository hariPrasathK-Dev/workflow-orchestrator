# 📝 How to Run the Server

## Simple Command

```bash
npm start
```

That's it! The server will start on port 5000.

---

## What Happens When You Run `npm start`?

1. **Loads environment variables** from `.env` file
2. **Connects to MongoDB** (your Atlas cluster)
3. **Connects to Redis** (Upstash)
4. **Connects to RabbitMQ** (CloudAMQP)
5. **Starts Express server** on port 5000

---

## Expected Output

```
🚀 Starting Workflow Orchestrator...

✅ MongoDB Connected: cluster.mongodb.net
📊 Database: workflow-orchestrator
✅ Redis Connected
🚀 Redis Ready to accept commands
✅ RabbitMQ Connected
📡 RabbitMQ Channel Created
📬 Queue declared: webhook_events
📬 Queue declared: workflow_execution
📬 Queue declared: email_actions
📬 Queue declared: http_actions

✅ All services connected successfully!

🌐 Server running on port 5000
📍 API URL: http://localhost:5000
📖 Health check: http://localhost:5000/
```

---

## Important Notes

### 🔄 Making Code Changes

**Since we're using `node` (not nodemon):**
- When you change code, the server **won't auto-restart**
- You must **manually restart** the server:
  1. Press `Ctrl + C` to stop the server
  2. Run `npm start` again

**This is normal and fine for learning!**

---

### 🛑 Stopping the Server

Press `Ctrl + C` in the terminal

---

### 🐛 If Server Won't Start

1. **Check .env file** - Make sure all values are correct
2. **Check cloud services** - MongoDB, Redis, RabbitMQ should be "Active"
3. **Check port 5000** - Make sure nothing else is using it
4. **Read error messages** - They usually tell you what's wrong

---

## Testing the Server

Once server is running, open browser or Postman:

**Health Check**:
```
GET http://localhost:5000/
```

You should see:
```json
{
  "success": true,
  "message": "Workflow Orchestrator API is running! 🚀",
  "version": "1.0.0",
  "endpoints": {
    "webhooks": "/api/webhooks",
    "workflows": "/api/workflows"
  }
}
```

**✅ Server is working!**

---

## Next Steps

Once server is running successfully:
1. Follow **MANUAL_TESTING.md** to test webhooks
2. Create workflows and webhooks
3. Trigger webhooks and see them queued in RabbitMQ

**Happy coding!** 🚀
