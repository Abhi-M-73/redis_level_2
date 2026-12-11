import express from 'express';
import { createUser, getAllUser } from '../controllers/user.controller.js';
import rateLimiter from '../middlewares/rateLimiter.js';

const userRouter = express.Router();

userRouter.post("/create", createUser);
userRouter.get("/get", rateLimiter, getAllUser);

export default userRouter;