import { Worker } from "bullmq";
import redis from "../config/redis.js";
import sendEmail from "./sendEmail.js";

const emailWorker = new Worker("email-queue", async (job) => {
    const { email } = job.data;
    console.log(`Processing email job ${job.id} for ${email}`);
    const result = await sendEmail(email);
    console.log(result);
    return result;
}, { connection: redis });

emailWorker.on("completed", (job) => {
    console.log(`Email job completed: ${job.id}`);
});

emailWorker.on("failed", (job, error) => {
    console.log(`Email job failed: ${job?.id}`, error.message);
});

export default emailWorker