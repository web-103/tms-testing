import Queue, { Job } from "bull";
import Redis from "ioredis";

// Shared Redis connection
const redisOptions = {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
};

export const jobQueue = new Queue("job-queue", {
    redis: redisOptions,
});

// Add jobs
export const addJob = async (data: any, socketId?: string) => {

    await jobQueue.add("process-task", { ...data, socketId }, {
        attempts: 3, // retry 3 times if failed
        backoff: 5000, // wait 5s before retry
        removeOnComplete: true,
        removeOnFail: false,
    });
};
