import { EventEmitter } from "events";
import fs from "fs";
import { parse } from "csv-parse/sync";
import models from "../models";
import path from "path";
import { CONSTANT, USERTYPES } from "../utils/constant";

interface ImportJob {
  id: string;
  filePath: string;
  userId: string;
  originalFileName: string;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  result?: {
    importedCount: number;
    errorCount: number;
    errors?: string[];
    fileName: string;
  };
  error?: string;
  createdAt: Date;
  updatedAt: Date;
  moduleId?: number;
}

class ImportQueue {
  private jobs: Record<string, ImportJob> = {};
  private readonly queue: string[] = [];
  private readonly emitter = new EventEmitter();
  private readonly concurrentJobs = 3;
  private activeJobs = 0;
  private readonly tempDir = path.join(__dirname, "../../uploads");

  constructor() {
    this.emitter.on("processNext", () => this.processNext());
    this.ensureTempDirExists();
  }

  private ensureTempDirExists() {
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async addJob(
    filePath: string,
    userId: string,
    originalFileName: string,
    moduleId: number
  ): Promise<string> {
    const jobId = `job_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const now = new Date();

    const newJob: ImportJob = {
      id: jobId,
      filePath,
      userId,
      originalFileName,
      status: "pending",
      progress: 0,
      createdAt: now,
      updatedAt: now,
      moduleId,
    };

    this.jobs[jobId] = newJob;
    this.queue.push(jobId);

    if (this.activeJobs < this.concurrentJobs) {
      this.emitter.emit("processNext");
    }

    return jobId;
  }

  getJob(jobId: string): ImportJob | null {
    return this.jobs[jobId] || null;
  }

  private async processNext() {
    if (this.activeJobs >= this.concurrentJobs || this.queue.length === 0) {
      return;
    }

    this.activeJobs++;
    const jobId = this.queue.shift();
    const job = this.jobs[jobId];

    try {
      job.status = "processing";
      job.updatedAt = new Date();

      const result = await this.processJob(job);

      job.status = "completed";
      job.result = result;
      job.progress = 100;
      job.updatedAt = new Date();
    } catch (error) {
      job.status = "failed";
      job.error = error instanceof Error ? error.message : String(error);
      job.updatedAt = new Date();
    } finally {
      this.activeJobs--;
      this.cleanupJobFile(job.filePath);
      this.emitter.emit("processNext");
    }
  }

  private cleanupJobFile(filePath: string) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error("Error cleaning up file:", filePath, error);
    }
  }

  private async processJob(job: ImportJob) {
    const { filePath, userId, moduleId } = job;
    const fileContent = fs.readFileSync(filePath);
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    if (!records || records.length === 0) {
      throw new Error("CSV file is empty or invalid");
    }

    const results = [];
    const errors = [];

    for (const [index, record] of records.entries()) {
      try {
        const result = await this.processRecord(record, userId, moduleId);
        if (result) results.push(result);
      } catch (error) {
        let errorMessage: string;
        if (error instanceof Error) {
          errorMessage = error.message;
        } else if (typeof error === "object" && error !== null) {
          try {
            errorMessage = JSON.stringify(error);
          } catch {
            errorMessage = "[object Object]";
          }
        } else {
          errorMessage = String(error);
        }
        errors.push(`Row ${index + 1}: ${errorMessage}`);
      }

      job.progress = Math.floor((index / records.length) * 100);
      job.updatedAt = new Date();
    }

    return {
      importedCount: results.length,
      errorCount: errors.length,
      errors: errors.length > 0 ? errors : undefined,
      fileName: job.originalFileName,
    };
  }

  private async processRecord(
    record: any,
    userId: string,
    testSuiteId: number
  ) {
    // Validate required fields
    const requiredFields = [
      "title",
      "teststep",
      "comment",
      "priority",
      "expected_outcome",
    ];

    const missingFields = requiredFields.filter((field) => !record[field]);
    if (missingFields.length > 0) {
      throw new Error(`Missing required fields: ${missingFields.join(", ")}`);
    }

    const priority = await models.TestPriority.findOne({
      where: { value: record.priority, deletedAt: null },
    });

    if (!priority) {
      throw new Error("Priority not found");
    }

    // Fetch user
    const user = await models.Users.findOne({ where: { id: userId } });
    if (!user) {
      throw new Error("User not found");
    }

    let tag = null;
    if (record.tag) {
      let whereCondition: { value: any; deletedAt: any; createdBy?: any } = {
        value: record.tag,
        deletedAt: null,
      };

      if (user.userType === USERTYPES.QA) {
        whereCondition.createdBy = user.clientId;
      }
      if (user.userType === USERTYPES.CLIENT_ADMIN) {
        whereCondition.createdBy = userId;
      }

      tag = await models.Tags.findOne({
        where: whereCondition,
      });

      if (!tag) {
        throw new Error(`Tag "${record.tag}" not found`);
      }
    }

    // Check if test case with same title already exists in this test suite
    const existingTestCase = await models.TestCase.findOne({
      where: {
        title: record.title,
        testSuiteId: testSuiteId,
        deletedAt: null,
      },
    });

    if (existingTestCase) {
      throw new Error(
        `Test case with title "${record.title}" already exists in this test suite`
      );
    }

    const existingTestSuite = await models.TestSuites.findOne({
      where: {
        id: testSuiteId,
        deletedAt: null,
      },
      include: [
        {
          model: models.Modules,
          as: "modules",
          include: [
            {
              model: models.Projects,
              as: "project",
            },
          ],
        },
      ],
    });

    // Create test case
    // const projectPrefix = existingTestSuite.modules.project.name
    //   .split(" ")
    //   .filter((word) => word.trim().length > 0)
    //   .map((word) => word[0].toUpperCase())
    //   .join("");

    // const tempName = `${projectPrefix}-TC-temp`;


    // const finalName = `${projectPrefix}-TC-${countTestCase.count + 1}`;
    
    let moduleCode, scenarioCode, finalName;
    moduleCode = existingTestSuite.modules.name.substring(0, 3).toUpperCase();
    scenarioCode = Math.floor(100 + Math.random() * 900);
        const countTestCase = await models.TestCase.findAndCountAll({
      where: {
        projectId: +existingTestSuite.modules.project.id,
        deletedAt: null,
      },
    });

    if (
      !countTestCase ||
      countTestCase.count === 0 ||
      !countTestCase.rows[0]?.testCaseIdentifier
    ) {
      finalName = `TC-${moduleCode}-${scenarioCode}-001`;
    } else {
      const lastIdentifier = countTestCase.rows[0].testCaseIdentifier;
      const parts = lastIdentifier.split("-");
      const lastNumber = parseInt(parts[parts.length - 1], 10) || 0;
      const nextNumber = lastNumber + 1;
      const randomSuffix = String(nextNumber).padStart(3, "0");      
      finalName = `TC-${moduleCode}-${scenarioCode}-${randomSuffix}`;
    }

    const testCase = await models.TestCase.create({
      moduleId: +existingTestSuite.modules.id,
      projectId: +existingTestSuite.modules.project.id,
      testCaseIdentifier: finalName,
      createdBy: +userId,
      isActive: true,
      isCompleted: false,
      title: record.title,
      description: record.teststep,
      notes: record.comment,
      testSuiteId: testSuiteId,
      statusPriorityId: priority.id,
      tagsId: tag?.id,
      expectedOutcome: record.expected_outcome,
      testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.IMPORTED,
    });

    // Update with final identifier
    await testCase.update({ testCaseIdentifier: finalName });

    return testCase;
  }

  async waitForJobCompletion(
    jobId: string,
    timeoutMs: number
  ): Promise<{
    status: "completed" | "failed" | "timeout";
    result?: any;
    error?: string;
  }> {
    return new Promise((resolve) => {
      const startTime = Date.now();

      const checkInterval = setInterval(() => {
        const job = this.getJob(jobId);

        if (!job) {
          clearInterval(checkInterval);
          return resolve({
            status: "failed",
            error: "Job not found",
          });
        }

        if (job.status === "completed") {
          clearInterval(checkInterval);
          return resolve({
            status: "completed",
            result: job.result,
          });
        }

        if (job.status === "failed") {
          clearInterval(checkInterval);
          return resolve({
            status: "failed",
            result: job.result,
            error: job.error,
          });
        }

        if (Date.now() - startTime > timeoutMs) {
          clearInterval(checkInterval);
          return resolve({
            status: "timeout",
            error: "Job processing timed out",
          });
        }
      }, 100); // Check every 100ms
    });
  }
}

// Singleton instance
export const importQueue = new ImportQueue();
