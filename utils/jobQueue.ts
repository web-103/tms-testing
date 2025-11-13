import Queue from "bull";

// Shared Redis connection
const redisOptions = {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
};

export const jobQueue = new Queue("job-queue", {
    redis: redisOptions,
    settings: {
        lockDuration: 30 * 60 * 1000,
        stalledInterval: 120 * 1000,
        maxStalledCount: 3,
        lockRenewTime: 5000,
    },
});

// Add jobs
export const addJob = async (data: any, socketId?: string) => {
    console.log("🚀 ~ addJob ~ data:", data)

    await jobQueue.add("process-task", { ...data, socketId }, {
        attempts: 3, // retry 3 times if failed
        backoff: 5000, // wait 5s before retry
        removeOnComplete: true,
        removeOnFail: false,
    });
};
