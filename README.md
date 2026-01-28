# 🚀 Workflow Orchestrator

A powerful, event-driven workflow automation platform built with Node.js, similar to Zapier or n8n. Automate tasks by creating workflows triggered by webhooks or schedules, with support for conditional logic, data transformation, and automatic error handling.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-green.svg)](https://www.mongodb.com/)
[![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3.x-orange.svg)](https://www.rabbitmq.com/)
[![Redis](https://img.shields.io/badge/Redis-7.x-red.svg)](https://redis.io/)

---

## ✨ Features

### Core Capabilities
- 🎯 **Webhook Receiver** - Secure webhook endpoints with HMAC signature validation
- ⚙️ **Workflow Engine** - Execute multi-step workflows asynchronously
- 📧 **Email Actions** - Send emails via SMTP (Nodemailer)
- 🌐 **HTTP Actions** - Make API calls to external services
- 🔄 **Data Transformation** - Extract, map, and format data between steps
- 🔀 **Conditional Logic** - If-then-else branching with 12 operators
- ⏰ **Scheduled Workflows** - Cron-based periodic execution
- 🔁 **Automatic Retries** - Exponential backoff for failed steps
- 📊 **Execution Tracking** - Comprehensive logging and monitoring

### Technical Highlights
- **Event-Driven Architecture** - Decoupled components using message queues
- **Scalable** - Horizontal scaling with multiple workers
- **Resilient** - Automatic retry with exponential backoff
- **Secure** - HMAC authentication, environment-based configuration
- **Production-Ready** - Error handling, logging, graceful shutdown

---

## 🏗️ Architecture

```
┌─────────────┐
│   Webhook   │ → Validate → Save to MongoDB → Publish to Queue
└─────────────┘                                        ↓
                                                  RabbitMQ
                                                       ↓
┌─────────────┐                              ┌────────────────┐
│  Scheduler  │ → Cron Job → Publish ────────→  Workflow      │
└─────────────┘                              │    Worker      │
                                             └────────────────┘
                                                       ↓
                                             Execute Steps:
                                             • Conditional Logic
                                             • Data Transform
                                             • Email / HTTP
                                             • Retry on Failure
                                                       ↓
                                             Update Execution Log
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker Desktop
- MongoDB Atlas account (free tier)

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd workflow-orchestrator
npm install
```

### 2. Setup Services
```bash
# Start Redis
docker run -d --name redis -p 6379:6379 redis:latest

# Start RabbitMQ
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your MongoDB Atlas connection string
```

### 4. Start Application
```bash
# Terminal 1: API Server
npm start

# Terminal 2: Workflow Worker
npm run worker

# Terminal 3: Scheduler (optional)
npm run scheduler
```

### 5. Create Your First Workflow
See [QUICK_START.md](docs/QUICK_START.md) for detailed walkthrough.

---

## 📚 Documentation

- **[Quick Start Guide](docs/QUICK_START.md)** - Step-by-step tutorial
- **[API Reference](docs/API_REFERENCE.md)** - All endpoints and examples
- **[Deployment Guide](docs/DEPLOYMENT_GUIDE.md)** - Production deployment
- **[Testing Guide](docs/TESTING_GUIDE.md)** - How to test workflows
- **[Troubleshooting](docs/TROUBLESHOOTING.md)** - Common issues and solutions
- **[Examples](docs/EXAMPLES.md)** - Real-world use cases

### Feature Documentation
- [Feature 1: Webhook Receiver](docs/FEATURE_1_EXPLANATION.md)
- [Feature 2: Workflow Worker](docs/FEATURE_2_EXPLANATION.md)
- [Feature 3: Advanced Features](docs/FEATURE_3_EXPLANATION.md)
- [Feature 4: Error Handling](docs/FEATURE_4_EXPLANATION.md)

---

## 🎯 Use Cases

### 1. User Onboarding
```
New user signs up → Send welcome email → Add to CRM → Notify Slack
```

### 2. Payment Processing
```
Payment received → Update database → Send receipt → Generate invoice
```

### 3. Daily Reports
```
Every day at 9 AM → Fetch analytics → Generate report → Email to team
```

### 4. Order Processing
```
New order → If high value → Notify VIP team
           → Else → Notify regular team
```

---

## 🛠️ Tech Stack

**Backend:**
- Node.js & Express.js
- MongoDB (Mongoose)
- Redis (ioredis)
- RabbitMQ (amqplib)

**Libraries:**
- Nodemailer (email)
- Axios (HTTP requests)
- node-cron (scheduling)
- crypto (HMAC validation)

**DevOps:**
- Docker
- MongoDB Atlas
- Environment-based config

---

## 📁 Project Structure

```
workflow-orchestrator/
├── src/
│   ├── actions/           # Action handlers (email, HTTP, transform)
│   ├── config/            # Database, Redis, RabbitMQ config
│   ├── controllers/       # API controllers
│   ├── middleware/        # Validation, error handling
│   ├── models/            # Mongoose schemas
│   ├── routes/            # Express routes
│   ├── services/          # Business logic (executor, queue)
│   ├── workers/           # Background workers
│   └── app.js             # Main application
├── docs/                  # Documentation
├── .env.example           # Environment template
└── package.json
```

---

## 🔒 Security

- **HMAC Signature Validation** - Verify webhook authenticity
- **Environment Variables** - No hardcoded secrets
- **Input Validation** - Joi schema validation
- **Error Handling** - Secure error messages

---

## 🚢 Deployment

### Docker Compose (Recommended)
```bash
docker-compose up -d
```

### Cloud Platforms
- **Railway** - One-click deploy
- **Render** - Free tier available
- **Heroku** - Easy deployment

See [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for details.

---

## 🧪 Testing

```bash
# Run API server
npm start

# Run worker
npm run worker

# Test webhook endpoint
curl -X POST http://localhost:5000/webhooks/YOUR_WEBHOOK_ID \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: YOUR_HMAC_SIGNATURE" \
  -d '{"email": "test@example.com"}'
```

See [TESTING_GUIDE.md](docs/TESTING_GUIDE.md) for comprehensive testing.

---

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

## 📝 License

MIT License - see LICENSE file for details

---

## 🙏 Acknowledgments

Built with inspiration from:
- Zapier
- n8n
- Temporal
- AWS Step Functions

---

## 📧 Support

- **Issues**: [GitHub Issues](your-repo-url/issues)
- **Discussions**: [GitHub Discussions](your-repo-url/discussions)
- **Email**: your-email@example.com

---

## 🎓 Learning Resources

This project demonstrates:
- Event-driven architecture
- Message queue patterns
- Microservices design
- Async/await patterns
- Error handling best practices
- Production-ready Node.js applications

Perfect for portfolio and resume! 🚀
