# 🚀 Quick Setup - Docker Services

## Run Redis
```bash
docker run -d --name redis -p 6379:6379 redis:latest
```

## Run RabbitMQ
```bash
docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management
```

## RabbitMQ Management UI
http://localhost:15672
- Username: `guest`
- Password: `guest`

## Start Application
```bash
npm start
```

You should see all ✅ for MongoDB, Redis, and RabbitMQ!
