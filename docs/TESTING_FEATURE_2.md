# 🧪 Testing Feature 2: Workflow Worker

## Prerequisites

Make sure you have:
- ✅ MongoDB running (Atlas or local)
- ✅ Redis running (Docker: `docker ps | grep redis`)
- ✅ RabbitMQ running (Docker: `docker ps | grep rabbitmq`)

---

## 🚀 Step-by-Step Testing

### Step 1: Start the API Server

Open **Terminal 1**:
```bash
cd "c:\Users\hp859\Desktop\Node.js & Express\workflow-orchestrator"
npm start
```

You should see:
```
✅ MongoDB Connected
✅ Redis Connected
✅ RabbitMQ Connected
🌐 Server running on port 5000
```

---

### Step 2: Start the Worker

Open **Terminal 2**:
```bash
cd "c:\Users\hp859\Desktop\Node.js & Express\workflow-orchestrator"
npm run worker
```

You should see:
```
✅ MongoDB Connected
✅ RabbitMQ Connected
👂 Worker listening to queue: workflow_execution
💡 Waiting for workflow execution jobs...
```

**Keep both terminals open!**

---

### Step 3: Create a Workflow

Use Thunder Client / Postman:

**Request:**
```
POST http://localhost:5000/api/workflows
Content-Type: application/json

{
  "name": "Welcome Email Workflow",
  "description": "Send welcome email to new users",
  "trigger": {
    "type": "webhook"
  },
  "steps": [
    {
      "name": "Send Welcome Email",
      "type": "email",
      "config": {
        "to": "{{data.email}}",
        "subject": "Welcome {{data.name}}!",
        "body": "Hi {{data.name}}, thanks for signing up! We're excited to have you."
      }
    }
  ],
  "isActive": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "65abc123...",
    "name": "Welcome Email Workflow",
    ...
  }
}
```

**Copy the `_id` - you'll need it!**

---

### Step 4: Create a Webhook

**Request:**
```
POST http://localhost:5000/api/webhooks
Content-Type: application/json

{
  "name": "User Signup Webhook",
  "description": "Triggered when user signs up",
  "workflowId": "65abc123..."  ← Paste workflow ID here
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "65def456...",
    "webhookId": "wh_abc123xyz",
    "secret": "whsec_xyz789...",
    ...
  }
}
```

**Copy:**
- `webhookId` (e.g., `wh_abc123xyz`)
- `secret` (e.g., `whsec_xyz789...`)

---

### Step 5: Generate HMAC Signature

Use this Node.js script or online tool:

```javascript
const crypto = require('crypto');

const secret = 'whsec_xyz789...';  // Your webhook secret
const payload = JSON.stringify({
  email: "john@example.com",
  name: "John Doe"
});

const signature = crypto
  .createHmac('sha256', secret)
  .update(payload)
  .digest('hex');

console.log('Signature:', signature);
```

---

### Step 6: Trigger the Webhook

**Request:**
```
POST http://localhost:5000/webhooks/wh_abc123xyz
Content-Type: application/json
X-Webhook-Signature: <signature_from_step_5>

{
  "email": "john@example.com",
  "name": "John Doe"
}
```

**Response (should be fast - <50ms):**
```json
{
  "success": true,
  "message": "Webhook received and queued for processing",
  "executionId": "65ghi789..."
}
```

---

### Step 7: Watch Worker Logs

In **Terminal 2** (worker), you should see:

```
📨 Received workflow execution job:
{
  "type": "workflow_execution",
  "data": {
    "executionId": "65ghi789...",
    "workflowId": "65abc123...",
    "inputData": {
      "email": "john@example.com",
      "name": "John Doe"
    }
  }
}

⚙️ Executing workflow: 65abc123...
📋 Workflow: Welcome Email Workflow
📝 Steps to execute: 1

⚙️ Executing Step 1/1: Send Welcome Email
   Type: email
   Config: {
     "to": "john@example.com",
     "subject": "Welcome John Doe!",
     "body": "Hi John Doe, thanks for signing up! We're excited to have you."
   }
   📧 Sending email to: john@example.com
   ✅ Email sent: <message-id>
   🔗 Preview URL: https://ethereal.email/message/...
   ✅ Step completed successfully

✅ Workflow execution completed successfully!
✅ Workflow execution completed and acknowledged
```

---

### Step 8: Check Email (Ethereal)

1. Copy the **Preview URL** from worker logs
2. Open in browser
3. You'll see the email that was "sent"

**Note:** Ethereal is a fake SMTP for testing. No real email is sent.

---

### Step 9: Verify Database

Check MongoDB for execution log:

```javascript
// In MongoDB Compass or Atlas
db.workflowexecutions.findOne({ _id: ObjectId("65ghi789...") })
```

You should see:
```json
{
  "_id": "65ghi789...",
  "status": "completed",
  "stepResults": [
    {
      "stepName": "Send Welcome Email",
      "stepType": "email",
      "status": "success",
      "output": {
        "success": true,
        "messageId": "...",
        "previewUrl": "https://ethereal.email/..."
      }
    }
  ],
  "startedAt": "2025-12-29T...",
  "completedAt": "2025-12-29T..."
}
```

---

## 🧪 Test HTTP Action

### Create HTTP Workflow

```
POST http://localhost:5000/api/workflows

{
  "name": "HTTP Test Workflow",
  "trigger": { "type": "webhook" },
  "steps": [
    {
      "name": "Call JSONPlaceholder API",
      "type": "http",
      "config": {
        "method": "POST",
        "url": "https://jsonplaceholder.typicode.com/posts",
        "headers": {
          "Content-Type": "application/json"
        },
        "body": {
          "title": "Post from {{data.name}}",
          "body": "This is a test post",
          "userId": 1
        }
      }
    }
  ]
}
```

Follow steps 4-7 to trigger it!

---

## ✅ Success Criteria

Feature 2 works if:
- ✅ Worker starts without errors
- ✅ Worker receives messages from queue
- ✅ Workflows execute step-by-step
- ✅ Email action sends emails (check Ethereal)
- ✅ HTTP action makes requests (check worker logs)
- ✅ Execution logs saved to MongoDB
- ✅ Variables substituted correctly ({{data.field}})

---

## 🐛 Troubleshooting

### Worker doesn't receive messages
- Check RabbitMQ is running: `docker ps | grep rabbitmq`
- Check queue exists: http://localhost:15672 (guest/guest)
- Verify API published message (check API logs)

### Email not sending
- Check SMTP credentials in `.env`
- For testing, Ethereal works without credentials
- Check worker logs for error messages

### HTTP request fails
- Check URL is accessible
- Verify request body format
- Check worker logs for response

---

## 🎉 Next Steps

Once testing is successful:
- Try creating multi-step workflows
- Test error scenarios (invalid email, bad URL)
- Check execution logs in MongoDB

**Feature 2 is complete!** 🚀
