import { Job } from "bull";
import { jobQueue } from "./jobQueue";
import { queuerunPlaywright, queuerunPlaywrightCSharp } from "./../controller/playwrightController";

// Sequential processing: concurrency defaults to 1

const processSingleJob = async (job: Job) => {
    try {
        if (job.data.language === "JavaScript") {
            await queuerunPlaywright(job.data);
        } else {
            try {
                await queuerunPlaywrightCSharp(job.data);
            } catch (err) {
                console.error(
                    `C# job ${job.id} encountered an error but will be marked completed:`,
                    err
                );
            }
        }
        console.log(`✅ Job ${job.id} completed`);
        return { status: "done" };
    } catch (err: any) {
        console.error(`❌ Job ${job.id} failed:`, err);
        throw err; // ensures Bull retries if configured
    }
};

jobQueue.process("process-task", 10, async (job: Job) => {
    return processSingleJob(job);
});

jobQueue.on("completed", (job) => {
    console.log(`✅ Job ${job.id} completed`);
});

jobQueue.on("failed", (job, err) => {
    console.error(`❌ Job ${job.id} failed: ${err.message}`);
});