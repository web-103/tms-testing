import { Job } from "bull";
import { jobQueue } from "./jobQueue";
import { queuerunPlaywright, queuerunPlaywrightCSharp } from "./../controller/playwrightController";

jobQueue.process("process-task", async (job: Job) => {
    console.log("🚀 ~ job:", job.data.language)
    console.log(`⚡ Processing job ${job.id}`);
    if (job.data.language === 'JavaScript') {
        await queuerunPlaywright(job.data);
    } else {
        await queuerunPlaywrightCSharp(job.data);
    }
    return { status: "done" };
});

// Example functions (your custom logic)

jobQueue.on("completed", (job) => {
    console.log(`✅ Job ${job.id} completed`);
});

jobQueue.on("failed", (job, err) => {
    console.error(`❌ Job ${job.id} failed: ${err.message}`);
});

