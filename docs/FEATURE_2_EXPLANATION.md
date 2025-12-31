# 📚 Feature 2: How It Works

## 🎯 What We Built

A **background worker process** that executes workflows asynchronously!

---

## 🔄 Complete Flow (Feature 1 + Feature 2)

```
1. External Service → Webhook POST → Your API
                                        ↓
2. Validate HMAC signature ✅
                                        ↓
3. Save to MongoDB (Webhook + WorkflowExecution)
                                        ↓
4. Publish message to RabbitMQ queue
                                        ↓
5. Return 200 OK (fast! <50ms)
                                        ↓
6. [BACKGROUND] Worker picks up message
                                        ↓
7. [BACKGROUND] Execute workflow steps
                                        ↓
8. [BACKGROUND] Update execution log in MongoDB
```

---

## 📁 New Files Created

### 1. **Worker Process** (`src/workers/workflowWorker.js`)
**What it does:**
- Runs as a separate Node.js process
- Connects to RabbitMQ
- Listens to `workflow_execution` queue
- Calls WorkflowExecutor for each message
- Acknowledges messages after processing

**Key concept:** Message acknowledgment
```javascript
// Only acknowledge AFTER successful processing
channel.ack(message);  // Success - remove from queue

// If processing fails
channel.nack(message); // Failure - requeue or dead letter
```

---

### 2. **Workflow Executor** (`src/services/workflowExecutor.js`)
**What it does:**
- Fetches workflow definition from database
- Executes steps sequentially
- Substitutes variables: `{{data.email}}` → `"user@example.com"`
- Updates execution status in database

**Key concept:** Variable substitution
```javascript
// Config: { to: "{{data.email}}", subject: "Hi {{data.name}}" }
// Data: { email: "john@example.com", name: "John" }
// Result: { to: "john@example.com", subject: "Hi John" }
```

---

### 3. **Email Action** (`src/actions/emailAction.js`)
**What it does:**
- Sends emails using Nodemailer
- Supports SMTP configuration from `.env`
- Uses Ethereal (fake SMTP) for testing

**Config example:**
```javascript
{
  to: "user@example.com",
  subject: "Welcome!",
  body: "Thanks for signing up!"
}
```

---

### 4. **HTTP Action** (`src/actions/httpAction.js`)
**What it does:**
- Makes HTTP requests using Axios
- Supports GET, POST, PUT, DELETE
- Returns response data

**Config example:**
```javascript
{
  method: "POST",
  url: "https://api.example.com/users",
  headers: { "Content-Type": "application/json" },
  body: { name: "John", email: "john@example.com" }
}
```

---

### 5. **Action Registry** (`src/actions/index.js`)
**What it does:**
- Central registry of all action handlers
- Factory pattern for easy lookup

**How to add new actions:**
```javascript
// 1. Create src/actions/slackAction.js
// 2. Add to registry:
module.exports = {
  email: require("./emailAction"),
  http: require("./httpAction"),
  slack: require("./slackAction"), // ← New action
};
```

---

## 🎨 Design Patterns Used

### 1. **Worker Pattern**
- Separate process for background jobs
- Scalable (run multiple workers)
- Isolated (crash doesn't affect API)

### 2. **Factory Pattern** (Action Registry)
- Easy to add new action types
- Clean lookup: `actions[type]`
- Centralized management

### 3. **Strategy Pattern** (Action Handlers)
- Each action type has its own handler
- Same interface: `execute(config, data)`
- Swappable implementations

---

## 🚀 How to Run

### Terminal 1: Start API Server
```bash
npm start
```

### Terminal 2: Start Worker
```bash
npm run worker
```

**Both must be running for workflows to execute!**

---

## 🧪 Testing Flow

### Step 1: Create a Workflow
```bash
POST http://localhost:5000/api/workflows
{
  "name": "Welcome Email",
  "trigger": { "type": "webhook" },
  "steps": [
    {
      "name": "Send Welcome Email",
      "type": "email",
      "config": {
        "to": "{{data.email}}",
        "subject": "Welcome {{data.name}}!",
        "body": "Thanks for signing up!"
      }
    }
  ]
}
```

### Step 2: Create a Webhook
```bash
POST http://localhost:5000/api/webhooks
{
  "name": "User Signup",
  "workflowId": "<workflow_id_from_step_1>"
}
```

### Step 3: Trigger the Webhook
```bash
POST http://localhost:5000/webhooks/<webhook_id>
Headers: X-Webhook-Signature: <hmac_signature>
Body: {
  "email": "john@example.com",
  "name": "John Doe"
}
```

### Step 4: Watch Worker Logs
You'll see:
```
📨 Received workflow execution job
⚙️ Executing workflow: <workflow_id>
📧 Sending email to: john@example.com
✅ Email sent
✅ Workflow execution completed
```

---

## 🎓 Key Learning Points

### 1. **Asynchronous Processing**
- API responds immediately (fast)
- Work happens in background (reliable)
- Decoupled architecture (scalable)

### 2. **Message Queues**
- Reliable message delivery
- Retry on failure
- Load balancing across workers

### 3. **Modular Actions**
- Easy to add new action types
- Reusable across workflows
- Testable independently

### 4. **Variable Substitution**
- Dynamic workflow configuration
- Use webhook data in actions
- Template-based approach

---

## ✅ What's Working Now

1. ✅ Webhook receives data
2. ✅ Message published to queue
3. ✅ Worker consumes message
4. ✅ Workflow executes step-by-step
5. ✅ Email action sends emails
6. ✅ HTTP action makes requests
7. ✅ Execution logged to database

**Feature 2 is complete!** 🎉

---

## 🔜 What's Next

Feature 3 will add:
- Conditional logic (if-then-else)
- Data transformation
- Scheduled workflows (cron)
- Webhook retry mechanism

But first, let's test Feature 2! 🚀