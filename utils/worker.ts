import { Job } from "bull";
import { jobQueue } from "./jobQueue";
import { queuerunPlaywright, queuerunPlaywrightCSharp } from "./../controller/playwrightController";

// Sequential processing: concurrency defaults to 1
jobQueue.process("process-task", 1, async (job: Job) => { // 1 ensures sequential
    console.log(`⚡ Processing job ${job.id}...`);

    // Report progress every 10s
    try {
        if (job.data.language === "JavaScript") {
            await queuerunPlaywright(job.data);
        } else {
            await queuerunPlaywrightCSharp(job.data);
        }

        console.log(`✅ Job ${job.id} completed`);
        return { status: "done" };
    } catch (err: any) {
        console.error(`❌ Job ${job.id} failed:`, err);
        throw err; // ensures Bull retries if configured
    } finally {
        console.log(`✅ Job ${job.id} completed`);
    }
});

// Event listeners for logging
jobQueue.on("completed", (job) => {
    console.log(`🎉 Job ${job.id} fully completed`);
});

jobQueue.on("failed", (job, err) => {
    console.error(`⚠️ Job ${job.id} failed: ${err.message}`);
});
jobQueue.on("progress", (job, progress) => {
    console.log(`🔄 Job ${job.id} progress: ${progress}%`);
});
jobQueue.on("stalled", (job) => {
    console.warn(`⏸️ Job ${job.id} stalled, will be reprocessed`);
});
jobQueue.on("drained", () => {
    console.log("📭 Queue drained: all waiting jobs have been processed");
});