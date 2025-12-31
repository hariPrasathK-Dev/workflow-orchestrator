# 📚 Feature 3: How It Works

## 🎯 What We Built

Advanced workflow features: **conditional logic**, **data transformation**, and **scheduled execution**!

---

## 🔄 Complete Flow (Features 1 + 2 + 3)

```
1. Webhook/Schedule → Queue → Worker
                                  ↓
2. Evaluate conditions (NEW!)
                                  ↓
3. Execute matching steps only
                                  ↓
4. Transform data between steps (NEW!)
                                  ↓
5. Update execution log
```

---

## 📁 New Features

### 1. **Conditional Logic** (`workflowExecutor.js`)
**What it does:**
- Evaluates conditions before executing steps
- Skips steps that don't match conditions
- Supports 12 operators

**Operators:**
- `==`, `!=` - Equality
- `>`, `>=`, `<`, `<=` - Comparison
- `contains`, `notContains` - String matching
- `startsWith`, `endsWith` - String position
- `exists`, `notExists` - Field presence

**Example:**
```javascript
{
  "name": "VIP Email",
  "type": "email",
  "condition": {
    "field": "data.orderTotal",
    "operator": ">",
    "value": 100
  },
  "config": { ... }
}
// Only executes if orderTotal > 100
```

---

### 2. **Data Transformation** (`transformAction.js`)
**What it does:**
- Transforms data between workflow steps
- Extracts, maps, and formats fields
- Supports 10 operations

**Operations:**
- `extract` - Get nested field
- `set` - Set static value
- `uppercase`, `lowercase`, `trim` - String operations
- `format` - Template strings
- `concat` - Combine fields
- `parseJSON` - Parse JSON strings
- `toNumber`, `toString` - Type conversion

**Example:**
```javascript
{
  "name": "Transform User Data",
  "type": "transform",
  "config": {
    "operations": [
      {
        "type": "extract",
        "from": "data.user.email",
        "to": "email"
      },
      {
        "type": "uppercase",
        "field": "data.name",
        "to": "name"
      },
      {
        "type": "format",
        "template": "Hello {{name}}!",
        "to": "greeting"
      }
    ]
  }
}
```

---

### 3. **Scheduled Workflows** (`schedulerWorker.js`)
**What it does:**
- Runs workflows on a schedule using cron
- No webhook trigger needed
- Perfect for periodic tasks

**Cron Examples:**
```
"0 9 * * *"     - Every day at 9 AM
"*/15 * * * *"  - Every 15 minutes
"0 0 * * 0"     - Every Sunday at midnight
"0 */6 * * *"   - Every 6 hours
```

**Example Workflow:**
```javascript
{
  "name": "Daily Report",
  "trigger": {
    "type": "schedule",
    "cron": "0 9 * * *"
  },
  "steps": [...]
}
```

---

## 🚀 How to Run

### Terminal 1: API Server
```bash
npm start
```

### Terminal 2: Workflow Worker
```bash
npm run worker
```

### Terminal 3: Scheduler (Optional)
```bash
npm run scheduler
```

**Run all 3 for full functionality!**

---

## 🧪 Testing Examples

### Test 1: Conditional Workflow
```javascript
POST /api/workflows
{
  "name": "Order Processing",
  "trigger": { "type": "webhook" },
  "steps": [
    {
      "name": "High Value Alert",
      "type": "email",
      "condition": {
        "field": "data.total",
        "operator": ">",
        "value": 100
      },
      "config": {
        "to": "vip@example.com",
        "subject": "High value order: ${{data.total}}"
      }
    },
    {
      "name": "Regular Alert",
      "type": "email",
      "condition": {
        "field": "data.total",
        "operator": "<=",
        "value": 100
      },
      "config": {
        "to": "sales@example.com",
        "subject": "New order: ${{data.total}}"
      }
    }
  ]
}
```

**Trigger with:**
```javascript
{ "total": 150 } // → Sends to VIP
{ "total": 50 }  // → Sends to sales
```

---

### Test 2: Data Transformation
```javascript
{
  "name": "User Onboarding",
  "steps": [
    {
      "name": "Transform Data",
      "type": "transform",
      "config": {
        "operations": [
          {
            "type": "extract",
            "from": "data.user.email",
            "to": "email"
          },
          {
            "type": "uppercase",
            "field": "data.user.firstName",
            "to": "name"
          }
        ]
      }
    },
    {
      "name": "Send Welcome Email",
      "type": "email",
      "config": {
        "to": "{{email}}",
        "subject": "Welcome {{name}}!"
      }
    }
  ]
}
```

---

### Test 3: Scheduled Workflow
```javascript
{
  "name": "Daily Health Check",
  "trigger": {
    "type": "schedule",
    "cron": "0 9 * * *"  // Every day at 9 AM
  },
  "steps": [
    {
      "name": "Check API",
      "type": "http",
      "config": {
        "method": "GET",
        "url": "https://api.example.com/health"
      }
    },
    {
      "name": "Send Report",
      "type": "email",
      "config": {
        "to": "admin@example.com",
        "subject": "Daily Health Check"
      }
    }
  ]
}
```

---

## ✅ What's Working Now

1. ✅ Conditional step execution
2. ✅ 12 comparison operators
3. ✅ Data transformation (10 operations)
4. ✅ Scheduled workflows (cron)
5. ✅ All features work with Features 1 & 2

**Feature 3 is complete!** 🎉

---

## 🎓 Key Learnings

### 1. **Conditional Logic**
- Steps execute only if conditions are met
- Supports complex business rules
- Skipped steps are logged

### 2. **Data Transformation**
- Clean and format data between steps
- Extract nested fields easily
- Adapt to different API formats

### 3. **Scheduled Execution**
- Automate periodic tasks
- No manual triggering needed
- Cron expressions for flexibility

---

## 🔜 What's Next

Feature 4 could add:
- Retry logic for failed steps
- Parallel step execution
- Workflow templates
- More action types (Slack, Database, etc.)

**But first, test Feature 3!** 🚀