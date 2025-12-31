# 🧪 Manual Testing Guide - Webhook Receiver

Follow these steps to manually test the webhook receiver system using **Postman** or **Thunder Client** (VS Code extension).

---

## 📋 Prerequisites

Before testing:
- ✅ Server is running (`npm run dev`)
- ✅ All services connected (MongoDB, Redis, RabbitMQ)
- ✅ Postman installed OR Thunder Client extension in VS Code

---

## 🚀 Testing Steps

### Step 1: Create a Workflow

**Endpoint**: `POST http://localhost:5000/api/workflows`

**Headers**:
```
Content-Type: application/json
```

**Body** (JSON):
```json
{
  "name": "New User Onboarding",
  "description": "Send welcome email when user signs up",
  "trigger": {
    "type": "webhook"
  },
  "steps": [
    {
      "name": "Send Welcome Email",
      "type": "email",
      "config": {
        "to": "{{data.email}}",
        "subject": "Welcome!",
        "body": "Hi {{data.name}}, welcome aboard!"
      }
    }
  ]
}
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Workflow created successfully",
  "workflow": {
    "_id": "67...",
    "name": "New User Onboarding",
    ...
  }
}
```

**📝 COPY THE `_id` VALUE** - You'll need it for Step 2!

---

### Step 2: Create a Webhook

**Endpoint**: `POST http://localhost:5000/api/webhooks`

**Headers**:
```
Content-Type: application/json
```

**Body** (JSON):
```json
{
  "name": "User Signup Webhook",
  "description": "Triggered when new user signs up",
  "workflowId": "PASTE_WORKFLOW_ID_HERE"
}
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Webhook created successfully",
  "webhook": {
    "id": "67...",
    "webhookId": "abc123def456...",
    "name": "User Signup Webhook",
    "url": "http://localhost:5000/api/webhooks/abc123.../receive",
    "secret": "xyz789..."
  }
}
```

**📝 COPY THE `webhookId`** - You'll need it for Step 3!

---

### Step 3: Trigger the Webhook

**Endpoint**: `POST http://localhost:5000/api/webhooks/{webhookId}/receive`

Replace `{webhookId}` with the value from Step 2.

**Headers**:
```
Content-Type: application/json
```

**Body** (JSON):
```json
{
  "event": "user.created",
  "data": {
    "email": "john@example.com",
    "name": "John Doe",
    "userId": "12345"
  }
}
```

**Expected Response**:
```json
{
  "success": true,
  "message": "Webhook received and queued for processing",
  "executionId": "67..."
}
```

**✅ SUCCESS!** Your webhook was received and queued!

---

### Step 4: Verify in RabbitMQ

1. Go to your **CloudAMQP dashboard**
2. Click on your instance
3. Click **"RabbitMQ Manager"** button
4. Go to **"Queues"** tab
5. Find `workflow_execution` queue
6. You should see **1 message ready**

**This proves the message was successfully queued!** 🎉

---

### Step 5: List All Webhooks

**Endpoint**: `GET http://localhost:5000/api/webhooks`

**Expected Response**:
```json
{
  "success": true,
  "count": 1,
  "webhooks": [
    {
      "_id": "67...",
      "webhookId": "abc123...",
      "name": "User Signup Webhook",
      "callCount": 1,
      "lastTriggeredAt": "2025-12-27T...",
      "isActive": true,
      ...
    }
  ]
}
```

**Notice**: `callCount` is now `1` and `lastTriggeredAt` is updated!

---

### Step 6: Get Specific Webhook

**Endpoint**: `GET http://localhost:5000/api/webhooks/{id}`

Replace `{id}` with the `_id` from Step 5.

**Expected Response**:
```json
{
  "success": true,
  "webhook": {
    "_id": "67...",
    "webhookId": "abc123...",
    "name": "User Signup Webhook",
    "workflowId": {
      "name": "New User Onboarding",
      "steps": [...]
    },
    ...
  }
}
```

---

### Step 7: Toggle Webhook (Disable)

**Endpoint**: `PATCH http://localhost:5000/api/webhooks/{id}/toggle`

Replace `{id}` with the webhook `_id`.

**Expected Response**:
```json
{
  "success": true,
  "message": "Webhook deactivated",
  "webhook": {
    "isActive": false,
    ...
  }
}
```

Now if you try to trigger the webhook (Step 3), you'll get:
```json
{
  "success": false,
  "message": "Webhook is inactive"
}
```

**Toggle again to reactivate!**

---

### Step 8: Delete Webhook

**Endpoint**: `DELETE http://localhost:5000/api/webhooks/{id}`

**Expected Response**:
```json
{
  "success": true,
  "message": "Webhook deleted successfully"
}
```

---

## 🎯 Testing Checklist

- [ ] Create workflow successfully
- [ ] Create webhook successfully
- [ ] Trigger webhook and get success response
- [ ] Verify message appears in RabbitMQ queue
- [ ] List webhooks shows updated callCount
- [ ] Get specific webhook returns details
- [ ] Toggle webhook deactivates it
- [ ] Triggering inactive webhook fails
- [ ] Toggle again reactivates webhook
- [ ] Delete webhook works

---

## 🧪 Advanced Testing

### Test Invalid Workflow ID

Create webhook with non-existent workflow ID:
```json
{
  "name": "Test",
  "workflowId": "000000000000000000000000"
}
```

**Expected**: Error (workflow not found)

---

### Test Duplicate Webhook Trigger

Trigger the same webhook multiple times and watch `callCount` increase!

---

### Test Different Payloads

Try different data in webhook trigger:
```json
{
  "event": "order.created",
  "data": {
    "orderId": "ORD-123",
    "amount": 99.99,
    "customer": "Jane Smith"
  }
}
```

---

## 📊 What to Check

### In Server Logs
```
📨 Webhook received: User Signup Webhook
📤 Message published to queue: workflow_execution
```

### In MongoDB (Optional)
- Check `webhooks` collection - see your webhook
- Check `workflows` collection - see your workflow
- Check `workflowexecutions` collection - see execution records

### In RabbitMQ Dashboard
- Go to "Queues" tab
- See `workflow_execution` queue
- Messages increase when you trigger webhooks

### In Upstash Redis (Optional)
- Go to "CLI" tab
- Run: `KEYS *` - see any cached data

---

## 🐛 Common Issues

### "Webhook not found"
- Check you're using `webhookId` (not `_id`) in the URL
- Verify webhook exists: `GET /api/webhooks`

### "Invalid webhook signature"
- For now, don't send `X-Webhook-Signature` header
- We'll add signature testing later

### "Error connecting to RabbitMQ"
- Check CloudAMQP dashboard - instance should be "Running"
- Verify `RABBITMQ_URL` in `.env` is correct

---

## ✅ Success Criteria

You've successfully tested Feature 1 if:
1. ✅ Created workflow and webhook
2. ✅ Triggered webhook and got success response
3. ✅ Message appeared in RabbitMQ queue
4. ✅ Webhook statistics updated (callCount, lastTriggeredAt)

**You're ready for Feature 2!** 🚀
