import { Job } from "bull";
import { jobQueue } from "./jobQueue";
import { queuerunPlaywright, queuerunPlaywrightCSharp } from "./../controller/playwrightController";

jobQueue.process("process-task", async (job: Job) => {
    console.log(`⚡ Processing job ${job.id}...`);

    // report progress every 10s
    const progressInterval = setInterval(() => {
        job.progress(50); // Bull v3 syntax
    }, 10000);

    try {
        if (job.data.language === "JavaScript") {
            await queuerunPlaywright(job.data);
        } else {
            await queuerunPlaywrightCSharp(job.data);
        }
        console.log(`✅ Job ${job.id} completed`);
        return { status: "done" };
    } catch (err) {
        console.error(`❌ Job ${job.id} failed:`, err);
        throw err; // so Bull retries if configured
    } finally {
        clearInterval(progressInterval);
    }
});



// Example functions (your custom logic)

jobQueue.on("completed", (job) => {
    console.log(`✅ Job ${job.id} completed`);
});

jobQueue.on("failed", (job, err) => {
    console.error(`❌ Job ${job.id} failed: ${err.message}`);
});

