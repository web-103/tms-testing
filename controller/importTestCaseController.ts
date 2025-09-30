import { NextFunction, Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _statuscode } from "../utils/helper";
import { CONSTANT, USERTYPES } from "../utils/constant";
import fs from "fs";
import { importQueue } from "../services/importQueueService";
import path from "path";
import { UploadedFile } from "express-fileupload";
import { validateTestCaseLimit } from "./testCaseController";
import models from "../models/index";
import { parse } from "csv-parse/sync";

/**
 * Handler to import test cases from uploaded CSV using express-fileupload
 */
export const importTestCasesFromCSV = [
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.files?.csvFile) {
      handleError(
        res,
        CONSTANT.TEST_CASE.FILE_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Import Test Cases"
      );
      return;
    }

    const file = Array.isArray(req.files.csvFile)
      ? req.files.csvFile[0]
      : req.files.csvFile;

    const validMimeTypes = ["text/csv"];
    const validExtensions = [".csv"];
    const ext = path.extname(file.name).toLowerCase();

    if (
      !validMimeTypes.includes(file.mimetype) ||
      !validExtensions.includes(ext)
    ) {
      if (file.tempFilePath) fs.unlinkSync(file.tempFilePath);
      handleError(
        res,
        CONSTANT.TEST_CASE.ONLY_CSV_FILE,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Import Test Cases"
      );
      return;
    }

    (req as Request & { uploadedFile?: UploadedFile }).uploadedFile = file;
    next();
  },

  async (req: Request, res: Response): Promise<void> => {
    try {
      const file = (req as any).uploadedFile;
      const { moduleId } = req.body;

      const uploadDir = path.join(__dirname, "../../uploads");
      if (!fs.existsSync(uploadDir))
        fs.mkdirSync(uploadDir, { recursive: true });
      const uniqueName = `upload-${Date.now()}${path.extname(file.name)}`;
      const destPath = path.join(uploadDir, uniqueName);
      fs.renameSync(file.tempFilePath, destPath);

      const fileContent = fs.readFileSync(destPath);
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      const newTestCaseCount = records.length;
      const clientId = req.user.id;

      if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
        const { exceeded } = await validateTestCaseLimit(
          +clientId,
          req,
          res,
          newTestCaseCount
        );
        if (exceeded) return;
      } else if (
        req.user.userType === USERTYPES.QA ||
        req.user.userType === USERTYPES.ADMIN
      ) {
        const loggedInUser = await models.Users.findByPk(+clientId);
        const { exceeded } = await validateTestCaseLimit(
          +loggedInUser.clientId,
          req,
          res,
          newTestCaseCount
        );
        if (exceeded) return;
      }

      const jobId = await importQueue.addJob(
        destPath,
        req.user.id,
        file.name,
        +moduleId
      );

      const jobResult = await importQueue.waitForJobCompletion(jobId, 30000);

      if (jobResult.status === "completed") {
        handleSuccess(
          res,
          CONSTANT.TEST_CASE.FILE_PROCESS_SUCCESS,
          {
            importedCount: jobResult.result.importedCount,
            errorCount: jobResult.result.errorCount,
            errors: jobResult.result.errors,
            fileName: file.name,
          },
          {},
          _statuscode.SUCCESS,
          "Import Test Cases"
        );
        return;
      } else {
        handleError(
          res,
          jobResult.error || CONSTANT.TEST_CASE.FILE_PROCESS_FAILED,
          {
            errorCount: jobResult.result?.errorCount ?? 0,
            errors: jobResult.result?.errors ?? [],
          },
          {},
          _statuscode.BAD_REQUEST,
          "Import Test Cases"
        );
        return;
      }
    } catch (err: any) {
      console.error("Import error:", err);

      const file = (req as any).uploadedFile;

      if (file?.tempFilePath && fs.existsSync(file.tempFilePath)) {
        fs.unlinkSync(file.tempFilePath);
      }
      const errorMessage = err instanceof Error ? err.message : "Unknown error";

      handleError(
        res,
        errorMessage,
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Import Test Cases"
      );
      return;
    }
  },
];

export const checkImportStatus = async (req: Request, res: Response) => {
  try {
    const jobId = req.params.jobId;
    if (!jobId) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.JOB_ID_REQUIRED,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Import Status"
      );
    }

    const job = importQueue.getJob(jobId);
    if (!job) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.JOB_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Import Status"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.JOB_IMPORT_STATUS,
      {
        jobId: job.id,
        status: job.status,
        progress: job.progress,
        result: job.result,
        error: job.error,
        fileName: job.originalFileName,
        createdAt: job.createdAt,
        updatedAt: job.updatedAt,
      },
      {},
      _statuscode.SUCCESS,
      "Import Status"
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Error checking import status:", errorMessage);

    return handleError(
      res,
      errorMessage,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Import Status"
    );
  }
};

export const cleanupOldJobs = async (req: Request, res: Response) => {
  try {
    return await handleSuccess(
      res,
      CONSTANT.TEST_CASE.CLEANUP_OPERATION_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Cleanup Jobs"
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return handleError(
      res,
      errorMessage,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Cleanup Jobs"
    );
  }
};
