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

### Code Explanation

Rate limiter ka implementation `middlewares/rateLimiter.js` me hai.

```javascript
const { ip } = req;
const key = `rate-limit:${ip}`;
```

Yahan Express request ki client IP nikal kar Redis key banayi jaati hai. Isi key ke through ek IP ke requests count ki jaati hain.

```javascript
const request = await redis.incr(key);
```

`INCR` Redis command current key ki value ko 1 se badhaati hai. Agar key pehle se exist nahi karti, Redis:

- Key ki value ko `0` set karta hai
- Value me `1` add karta hai
- Uske baad `1` return karta hai

```javascript
if (request === 1) {
  await redis.expire(key, 60);
}
```

Counter ki value pehli baar `1` hone par key ko 60 seconds ka TTL (`Time to Live`) diya jaata hai. TTL expire hone ke baad Redis key automatically delete ho jaati hai.

```javascript
if (request > 5) {
  return res.status(403).json({
    message: "To many requests.",
    success: false
  });
}
```

Counter 5 se zyada ho jaane par request ko reject kiya jaata hai:

- Request 1 se 5: allow hoti hai aur `next()` call hota hai
- Request 6 se aage: `403 Forbidden` milta hai
- 60 seconds ke baad: key delete hoti hai aur counter dobara `1` se start hota hai

```javascript
next();
```

Limit cross na hone par control next middleware ya controller ko milta hai.

### Redis Features Used

#### 1. Atomic Increment

`INCR` command Redis me atomically execute hota hai. Multiple requests ek saath aayein toh Redis counter ko safely increase karta hai aur count overwrite nahi hota.

#### 2. Key Expiration

`EXPIRE key 60` key ko 60 seconds baad automatically remove kar deta hai. Isse fixed-window rate limiting milti hai:

- Window shuru: IP ki pehli request
- Window duration: 60 seconds
- Window khatam: Redis key delete
- Naya window: next request par counter dobara `1`

#### 3. IP-Based Storage

Har IP ke liye alag Redis key store hoti hai:

```text
rate-limit:127.0.0.1
rate-limit:192.168.1.10
```

Ek IP ki limit doosri IP ko affect nahi karti.

#### 4. Redis Fault Handling

Redis se counter ya expiry operation ke waqt error aaye toh middleware `403` response ke saath error return karta hai:

```json
{
  "message": "Error in rate limiter",
  "success": false
}
```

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

## BullMQ Email Queue and Worker

Project me email sending ko background job ke through handle kiya gaya hai. User create hone ke baad email job Redis-backed BullMQ queue me add hota hai.

### Flow

1. `createUser` controller naya user MongoDB me save karta hai
2. User save hone ke baad `emailQueue.add()` se email job create hota hai
3. Job Redis me `email-queue` queue ke andar add hota hai
4. Server start hone par `utils/worker.js` ka BullMQ worker queue process karta hai
5. Worker `sendEmail()` function call karta hai
6. Email job complete hone par worker `completed` event aur console log deta hai

### Queue

Queue ka implementation `utils/queue.js` me hai:

```javascript
const emailQueue = new Queue("email-queue", { connection: redis });
```

Naya job controller me create kiya jaata hai:

```javascript
const emailJob = await emailQueue.add("emailQueue", { email });
```

Job add hone ke baad API response me job status milta hai:

```json
{
  "message": "User created successfully",
  "success": true,
  "emailJob": {
    "id": "1",
    "status": "started"
  },
  "user": {}
}
```

### Worker

Worker ka implementation `utils/worker.js` me hai:

```javascript
const emailWorker = new Worker(
  "email-queue",
  async (job) => {
    const { email } = job.data;
    const result = await sendEmail(email);
    return result;
  },
  { connection: redis }
);
```

Worker server start hone ke waqt automatically register hota hai:

```javascript
import "./utils/worker.js";
```

### Email Sender

`utils/sendEmail.js` me simulated email sender hai:

```javascript
const sendEmail = async (email) => {
  await new Promise((resolve) => setTimeout(resolve, 5000));
  return `Email sent to: ${email}`;
};
```

Abhi 5-second delay ke baad success message return hota hai. Later is function ko real email provider jaise Nodemailer, Resend, ya SendGrid ke saath replace kiya ja sakta hai.

### Console Logs

Email job ke lifecycle ke important steps console me visible hain:

```text
Email job started: 1 for user@example.com
Processing email job 1 for user@example.com
Email sent to: user@example.com
Email job completed: 1
```

Job fail hone par:

```text
Email job failed: 1 Error: ...
```

Job start hona sirf queue me job add hone ko indicate karta hai. Actual email send hone ki confirmation worker ke `completed` event aur `Email sent to:` console log se milti hai.