import { Job } from "bull";
import { jobQueue } from "./jobQueue";
import { queuerunPlaywright, queuerunPlaywrightCSharp } from "./../controller/playwrightController";

// Sequential processing: concurrency defaults to 1
jobQueue.process("process-task", 1, async (job: Job) => {
    console.log(`⚡ Processing job ${job.id}...`);
    await new Promise((r) => setImmediate(r)); // yield
    job.progress(0);

    const progressInterval = setInterval(() => {
        job.progress(50);
    }, 10000);

    try {
        // yield before heavy step
        await new Promise((r) => setImmediate(r));

        if (job.data.language === "JavaScript") {
            await queuerunPlaywright(job.data);
        } else {
            await queuerunPlaywrightCSharp(job.data);
        }

        console.log(`✅ Job ${job.id} completed`);
        return { status: "done" };
    } catch (err: any) {
        console.error(`❌ Job ${job.id} failed:`, err);
        throw err;
    } finally {
        job.progress(100);
        clearInterval(progressInterval);
        // yield after finishing to allow any pending renewal/log
        await new Promise((r) => setImmediate(r));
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