import { Job } from "bull";
import { jobQueue } from "./jobQueue";
import { queuerunPlaywright, queuerunPlaywrightCSharp } from "./../controller/playwrightController";

// Sequential processing: concurrency defaults to 1
jobQueue.process("process-task", 1, async (job: Job) => { // 1 ensures sequential
    console.log(`⚡ Processing job ${job.id}...`);

    // Report progress every 10s
    const heartbeat = setInterval(() => {
        try {
            job.progress(Math.floor(Date.now() / 1000));
        } catch (e) { }
    }, 10000);

    try {
        if (job.data.language === "JavaScript") {
            await queuerunPlaywright(job.data);
        } else {
            try {
                await queuerunPlaywrightCSharp(job.data);
            } catch (err) {
                console.error(`C# job ${job.id} encountered an error but will be marked completed:`, err);
            }
        }

        console.log(`✅ Job ${job.id} completed`);
        return { status: "done" };
    } catch (err: any) {
        console.error(`❌ Job ${job.id} failed:`, err);
        throw err; // ensures Bull retries if configured
    } finally {
        clearInterval(heartbeat);
    }
});

// Event listeners for logging
jobQueue.on("stalled", (job) => {
    console.warn(`⏸️ Job ${job.id} stalled, will be reprocessed`);
});
jobQueue.on("drained", () => {
    console.log("📭 Queue drained: all waiting jobs have been processed");
});