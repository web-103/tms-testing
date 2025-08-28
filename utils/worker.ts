import { Job } from "bull";
import { jobQueue } from "./jobQueue";
import { queuerunPlaywright } from "./../controller/playwrightController";

jobQueue.process("process-task", async (job: Job) => {
    console.log(`⚡ Processing job ${job.id}`);
    await queuerunPlaywright(job.data)
    return { status: "done" };
});

// Example functions (your custom logic)

jobQueue.on("completed", (job) => {
    console.log(`✅ Job ${job.id} completed`);
});

jobQueue.on("failed", (job, err) => {
    console.error(`❌ Job ${job.id} failed: ${err.message}`);
});

