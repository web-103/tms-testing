import Queue from "bull";

// Shared Redis connection
const redisOptions = {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
};

export const jobQueue = new Queue("job-queue-local", {
    redis: redisOptions,
    settings: {
        lockDuration: 30 * 1000,      // 30s lock (choose 30–120s)
        stalledInterval: 10 * 1000,   // check every 10s
        maxStalledCount: 20,
        lockRenewTime: 5000,
    },

});

// Add jobs
export const addJob = async (data: any, socketId?: string) => {
    console.log(socketId, "🚀 ~ addJob ~ data:", data)

    await jobQueue.add(
        "process-task",
        { ...data, socketId },
        {
            attempts: 1,
            backoff: 5000,
            removeOnComplete: true,
            removeOnFail: false,
        }
    );
};
