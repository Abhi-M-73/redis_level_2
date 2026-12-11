import redis from "../config/redis.js";
import User from "../models/user.model.js";
import emailQueue from "../utils/queue.js";

export const createUser = async (req, res) => {
    try {
        const { name, email, age } = req.body;

        if (!name || !email || !age) {
            return res.status(400).json({
                message: "All field are required",
                success: false,
            });
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({
                message: "User already exists",
                success: false,
            });
        }

        await redis.del("user:all");
        const user = await User.create({ name, email, age });
        const emailJob = await emailQueue.add("emailQueue", { email });
        console.log(`Email job started: ${emailJob.id} for ${email}`);

        return res.status(201).json({
            message: "User created successfully",
            success: true,
            emailJob: {
                id: emailJob.id,
                status: "started"
            },
            user
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error in creating user",
            success: false,
        });
    }
}


export const getAllUser = async (req, res) => {
    try {
        const cached = await redis.get("user:all");
        if (cached) {
            return res.status(200).json({
                message: "User From Redis",
                success: true,
                user: JSON.parse(cached)
            });
        }

        const user = await User.find();
        await redis.set("user:all", JSON.stringify(user));

        return res.status(200).json({
            message: "User From Database",
            success: true,
            user
        });
    } catch (error) {
        return res.status(500).json({
            message: "Error in finding user",
            success: false,
        });
    }
}