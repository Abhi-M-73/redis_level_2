# Backend Learning

Express aur MongoDB based user API project hai. Isme Redis ko cache aur IP-based rate limiting ke liye use kiya gaya hai.

## Features

- User create karna
- Saare users MongoDB se fetch karna
- Redis se user list cache karna
- IP-based rate limiting

## Tech Stack

- Node.js
- Express
- MongoDB / Mongoose
- Redis / ioredis
- Docker Compose

## Setup

1. Dependencies install kare:

```bash
npm install
```

2. Project root me `.env` file banaye:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
REDIS_URI=redis://127.0.0.1:6379
```

3. Redis start kare:

```bash
docker compose up -d
```

4. Server start kare:

```bash
npm run dev
```

## API Routes

### Create User

```http
POST /api/user/create
```

Request body:

```json
{
  "name": "Rahul",
  "email": "rahul@example.com",
  "age": 24
}
```

### Get All Users

```http
GET /api/user/get
```

Is route par Redis-based rate limiter apply hai.

## Rate Limiter

`GET /api/user/get` route par IP-based rate limiting apply ki gayi hai.

- Har unique IP ke liye Redis key banaya jaata hai: `rate-limit:<ip>`
- Har request par key ka counter increment hota hai
- First request ke time se 60 seconds ka expiry set hota hai
- 60 seconds ke andar 5 se zyada requests allowed nahi hain
- Limit exceed hone par API `403 Forbidden` response deti hai

Successful request response:

```json
{
  "message": "User From Redis",
  "success": true,
  "user": []
}
```

Rate limit exceed hone par:

```json
{
  "message": "To many requests.",
  "success": false
}
```

Window khatam hone ke baad Redis key expire ho jaati hai aur IP ka counter dobara shuru hota hai.