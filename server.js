import express from 'express';
import dotenv from 'dotenv';
import connectDb from './config/db.js';
import userRouter from './routes/user.routes.js';
import './utils/worker.js';

dotenv.config();

const port = process.env.PORT || 5000;
const app = express();

app.use(express.json());

app.use("/api/user", userRouter);

app.listen(port, () => {
    connectDb()
    console.log(`Server is running on port: ${port}`);
});