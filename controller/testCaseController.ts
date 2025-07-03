import { NextFunction, Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";

import models from "../models/index";
import {
  GeneratedTestCaseRequest,
  TestCaseRequest,
  UpdateTestCaseRequest,
} from "../types/testcase";
import { PaginationParams } from "../types/plan";
import { getPagination, getPaginationData } from "../utils/pagination";
import { CONSTANT, PROJECT, USERTYPES } from "../utils/constant";
import fs from "fs";
import { importQueue } from "../services/importQueueService";
import { Multer } from "multer";
import path from "path";
import { col, fn, Op, where } from "sequelize";
import { UploadedFile } from "express-fileupload";
import axios from "axios";
import { commonProjectQuery } from "./../services/commonQueryServices";
import { _upload, s3Instance } from "../utils/fileUpload";
import { TestCaseWhereCondition } from "../interfaces/testCase";

declare global {
  namespace Express {
    interface Request {
      files?: { [fieldname: string]: Multer.File[] };
    }
  }
}

export const handleTestCaseAttachments = async (
  files: UploadedFile | UploadedFile[] | undefined,
  testCaseId: number
) => {
  if (!files) return;

  let fileArray: UploadedFile[] = [];
  if (Array.isArray(files)) {
    fileArray = files;
  } else if (files) {
    fileArray = [files];
  }

  const allowedTypes = CONSTANT.TEST_CASE.ALLOWED_FILE_TYPES;
  const maxSize = CONSTANT.TEST_CASE.FILE_SIZE_LIMIT;

  for (const file of fileArray) {
    if (!allowedTypes.includes(file.mimetype)) continue;
    if (file.size > maxSize) continue;

    const result = await _upload(file);
    if (result.status === 1) {
      await models.TestCaseImage.create({
        testCaseId,
        name: result.name,
        fileType: file.mimetype,
      });
    } else {
      console.error("Upload failed:", result.err);
    }
  }
};

export const createTestCase = async (req: Request, res: Response) => {
  try {
    const body: TestCaseRequest = req.body;
    let files: UploadedFile | UploadedFile[] | undefined;
    if (req.files && "attachments" in req.files) {
      files = (req.files as any).attachments;
    } else {
      files = undefined;
    }

    const normalizedName = body.title.toLowerCase();

    const existingModule = await models.Modules.findOne({
      where: {
        id: +body.moduleId,
        deletedAt: null,
      },
      include: [{ model: models.Projects, as: "project" }],
    });

    if (!existingModule) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Create Test Case"
      );
    }

    const isTestcaseExist = await models.TestCase.findOne({
      where: {
        [Op.and]: [
          where(fn("lower", col("title")), normalizedName),
          { projectId: existingModule.project.id },

          { deletedAt: null },
        ],
      },
    });

    if (isTestcaseExist) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Test Case"
      );
    }

    const initials = existingModule.project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    const tempName = `${initials}-TC-temp`;

    const countTestCase = await models.TestCase.findAndCountAll({
      where: {
        projectId: +existingModule.project.id,
        deletedAt: null,
      },
      order: [["id", "DESC"]],
    });

    if (
      !req.body.tagsId ||
      req.body.tagsId === "undefined" ||
      req.body.tagsId === ""
    ) {
      req.body.tagsId = null;
    } else {
      req.body.tagsId = +req.body.tagsId;
    }

    const testCase = await models.TestCase.create({
      ...body,
      moduleId: +existingModule.id,
      projectId: +existingModule.project.id,
      testCaseIdentifier: tempName,
      testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.MANUAL,
      createdBy: +req.user.id,
    });

    let finalName: string;
    let moduleCode, scenarioCode;
    moduleCode = existingModule.name.substring(0, 3).toUpperCase();

    const length = Math.floor(Math.random() * 2) + 2;
    scenarioCode = "";
    for (let i = 0; i < length; i++) {
      scenarioCode +=
        CONSTANT.letters[Math.floor(Math.random() * CONSTANT.letters.length)];
    }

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

    testCase.testCaseIdentifier = finalName;
    await testCase.save();

    await handleTestCaseAttachments(files, testCase.id);

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_CREATION_SUCCESS,
      testCase,
      {},
      _statuscode.SUCCESS,
      "Create Test Case"
    );
  } catch (error) {
    console.error("Error in Create Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Test Case"
    );
  }
};

export const listTestCases = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const {
      search,
      page,
      size,
      sortby,
      sortorder,
      projectId,
      module,
      status,
      type,
    } = req.query;

    const commonQuery = await commonProjectQuery(req.user.id);
    const projectWhereCondition = {
      id: projectId,
      deletedAt: null,
      ...commonQuery,
    };

    const projectExists = await models.Projects.findOne({
      where: projectWhereCondition,
    });

    if (!projectExists) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        {},
        {},
        _statuscode.FORBIDDEN,
        "List Test Cases"
      );
    }

    const { limit, offset } = getPagination(page, size);

    const whereCondition: TestCaseWhereCondition = {
      deletedAt: null,
      "$projects.deleted_at$": null,
    };

    if (status != undefined) {
      whereCondition.status = status;
    }

    if (projectId) {
      whereCondition.projectId = projectId;
    }

    if (module) {
      whereCondition.moduleId = +module;
    }

    if (type) {
      whereCondition.testCaseType = type;
    }

    if (typeof search === "string" && search !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "title",
        "description",
        "notes",
        "expectedOutcome",
        "testCaseIdentifier",
        "testCaseIdentifier",
        "$projects.name$",
      ]);
      Object.assign(whereCondition, searchValue);
    }

    const orderby: [string, SortOrder][] = [["createdAt", SortOrder.DESC]];
    if (
      typeof sortby === "string" &&
      typeof sortorder === "string" &&
      [SortOrder.ASC, SortOrder.DESC].includes(sortorder as SortOrder)
    ) {
      orderby[0] = [sortby, sortorder as SortOrder];
    }

    const testCases = await models.TestCase.findAndCountAll({
      where: whereCondition,
      attributes: { exclude: ["updatedAt", "deletedAt"] },
      include: [
        {
          model: models.Projects,
          as: "projects",
          attributes: { exclude: ["updatedAt", "deletedAt"] },
        },
        {
          model: models.Modules,
          as: "modules",
          required: false,
          attributes: { exclude: ["updatedAt", "deletedAt"] },
        },
        {
          model: models.Users,
          as: "users",
          attributes: ["email", "firstName", "lastName", "uniqueIdentifier"],
        },
      ],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASES_FETCH_SUCCESS,
      getPaginationData({ ...testCases }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List All Test Cases"
    );
  } catch (error) {
    console.error("Error in listing Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Test Cases"
    );
  }
};

export const listTestCasesWithProjectId = async (
  req: Request<
    {
      projectId: string;
    },
    {},
    {},
    PaginationParams
  >,
  res: Response
) => {
  try {
    const { page, size } = req.query;
    const { limit, offset } = getPagination(page, size);
    let whereCondition: TestCaseWhereCondition = {
      deletedAt: null,
      projectId: +req.params.projectId,
    };

    if (req.query.status) {
      whereCondition = { ...whereCondition, status: req.query.status };
    }

    const testCases = await models.TestCase.findAndCountAll({
      where: whereCondition,
      attributes: ["id", "title", "testCaseIdentifier"],
      order: [["createdAt", SortOrder.DESC]],
      limit,
      offset,
    });

    handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASES_FETCH_SUCCESS,
      getPaginationData({ ...testCases }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List All Test Cases"
    );
  } catch (error) {
    console.error("Error in listing Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Test Cases"
    );
  }
};

export const listTestCasesManage = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const {
      search,
      page,
      size,
      sortby,
      sortorder,
      module,
      isAi = "MANUAL",
      projectId,
    } = req.query;

    const { limit, offset } = getPagination(page, size);

    const whereCondition: TestCaseWhereCondition = {
      deletedAt: null,
      projectId,
    };

    if (module) {
      whereCondition.moduleId = +module;
    }

    whereCondition.testCaseType = isAi === "true" ? "AI" : "MANUAL";

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search, ["title"]);
      Object.assign(whereCondition, searchValue);
    }

    const orderby: [string, SortOrder][] = [["createdAt", SortOrder.DESC]];
    if (
      typeof sortby === "string" &&
      typeof sortorder === "string" &&
      [SortOrder.ASC, SortOrder.DESC].includes(sortorder as SortOrder)
    ) {
      orderby[0] = [sortby, sortorder as SortOrder];
    }

    const testCases = await models.TestCase.findAndCountAll({
      where: whereCondition,
      attributes: { exclude: ["updatedAt", "deletedAt"] },
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASES_FETCH_SUCCESS,
      getPaginationData({ ...testCases }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List All Test Cases"
    );
  } catch (error) {
    console.error("Error fetching test cases:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Test Cases"
    );
  }
};

export const viewTestCase = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const commonQuery = await commonProjectQuery(req.user.id);
    
    let whereCondition = {};


        if (req.user.userType !== USERTYPES.SUPER_ADMIN) {
          whereCondition = {
            deletedAt: null,
            ...commonQuery,
          };
        } else {
          whereCondition = {
            deletedAt: null,
          };
        }
    const testCase = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: [
        {
          model: models.Modules,
          as: "modules",
          where: { deletedAt: null },
          include: [
            {
              model: models.Projects,
              as: "project",
              where: whereCondition,
              required: true,
            },
          ],
        },
        {
          model: models.TestPriority,
          as: "statusPriority",
          attributes: ["id", "isActive", "slug", "value"],
        },
        {
          model: models.Tags,
          as: "tag",
          attributes: ["id", "isActive", "slug", "value"],
          required: false,
        },
        {
          model: models.TestCaseImage,
          as: "testCaseImages",
          attributes: ["id", "name", "fileType", "createdAt", "updatedAt"],
          where: {
            deletedAt: null,
          },
          required: false,
        },
      ],
    });

    if (!testCase) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "View Test Case"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_FETCH_SUCCESS,
      testCase,
      {},
      _statuscode.SUCCESS,
      "View Test Case"
    );
  } catch (error) {
    console.error("Error in getting Test Case by id:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "View Test Case"
    );
  }
};

export const updateTestCase = async (req: Request, res: Response) => {
  try {
    const body: UpdateTestCaseRequest = req.body;
    const files = req.files?.attachments;

    const { id } = req.params;

    const testCaseToUpdate = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!testCaseToUpdate) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Test Case"
      );
    }

    const commonQuery = await commonProjectQuery(req.user.id);
    const whereCondition = {
      id: testCaseToUpdate.projectId,
      deletedAt: null,
      ...commonQuery,
    };

    const project = await models.Projects.findOne({
      where: whereCondition,
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Update Test Case"
      );
    }

    if (body.moduleId !== undefined) {
      const isModuleExist = await models.Modules.findOne({
        where: {
          id: +body.moduleId,
          deletedAt: null,
        },
      });
      if (!isModuleExist) {
        return handleError(
          res,
          CONSTANT.MODULE.MODULE_NOT_FOUND,
          req.body,
          {},
          _statuscode.NOT_FOUND,
          "Create Test Case"
        );
      }
    }

    if (
      req.body.tagsId === undefined ||
      req.body.tagsId === null ||
      req.body.tagsId === ""
    ) {
      body.tagsId = null;
    } else {
      const parsed = Number(req.body.tagsId);
      if (isNaN(parsed)) {
        console.warn(`Unexpected tagsId value: ${req.body.tagsId}`);
        body.tagsId = null;
      } else {
        body.tagsId = parsed;
      }
    }

    const [affectedCount, updatedRows] = await models.TestCase.update(
      { ...body, updatedAt: new Date() },
      {
        where: { id: +id, deletedAt: null },
        returning: true,
      }
    );
    const updatedTestCase =
      updatedRows && updatedRows.length > 0 ? updatedRows[0] : undefined;

    if (affectedCount === 0 || !updatedTestCase) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Test Case"
      );
    }

    await handleTestCaseAttachments(files, updatedTestCase.id);

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_UPDATE_SUCCESS,
      updatedTestCase,
      {},
      _statuscode.SUCCESS,
      "Update Test Case"
    );
  } catch (error) {
    console.error("Error in Update Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Test Case"
    );
  }
};

export const deleteTestCaseAttachment = async (req: Request, res: Response) => {
  try {
    const { testCaseId, imageId } = req.params;

    const image = await models.TestCaseImage.findOne({
      where: {
        id: +imageId,
        testCaseId: +testCaseId,
        deletedAt: null,
      },
    });

    if (!image) {
      return handleError(
        res,
        "Attachment not found.",
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Test Case Attachment"
      );
    }

    const s3Key = `${process.env.AWS_STORAGE_KEY}/${image.name}`;

    try {
      await s3Instance
        .deleteObject({
          Bucket: process.env.BUCKET_NAME,
          Key: s3Key,
        })
        .promise();

      await image.update({ deletedAt: new Date() });

      return handleSuccess(
        res,
        "Attachment deleted successfully.",
        {},
        {},
        _statuscode.SUCCESS,
        "Delete Test Case Attachment"
      );
    } catch (s3Error) {
      console.error("S3 deletion failed:", s3Error);
      return handleError(
        res,
        "Failed to delete attachment from storage. Please try again.",
        {},
        {},
        _statuscode.SERVER_ERROR,
        "Delete Test Case Attachment"
      );
    }
  } catch (error) {
    console.error("Error in Delete Test Case Attachment:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete Test Case Attachment"
    );
  }
};

export const deleteTestCase = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const testCase = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!testCase) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Test Case"
      );
    }

    const commonQuery = await commonProjectQuery(req.user.id);
    const whereCondition = {
      id: testCase.projectId,
      deletedAt: null,
      ...commonQuery,
    };

    const project = await models.Projects.findOne({
      where: whereCondition,
    });

    if (!project) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        {},
        {},
        _statuscode.FORBIDDEN,
        "Delete Test Case"
      );
    }

    await models.TestCase.update(
      {
        deletedAt: new Date(),
      },
      {
        where: { id: +id },
      }
    );

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_DELETE_SUCCESS,
      { id: testCase.id },
      {},
      _statuscode.SUCCESS,
      "Delete Test Case"
    );
  } catch (error) {
    console.error("Error Deleting Test Case", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete Test Case"
    );
  }
};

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
        "Job ID is required",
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
        "Job not found",
        {},
        {},
        _statuscode.NOT_FOUND,
        "Import Status"
      );
    }

    return handleSuccess(
      res,
      "Import job status",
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
      "Cleanup operation completed",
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

export const generateTestCase = async (req: Request, res: Response) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;

    const isModuleExist = await models.Modules.findOne({
      where: {
        id: +req.body.project_context.moduleId,
        deletedAt: null,
      },
      include: [{ model: models.Projects, as: "project" }],
    });

    if (!isModuleExist) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Generate Test Case"
      );
    }
    if (req.body.bdd === null || req.body.bdd === undefined) {
      delete req.body.bdd;
    }

    if (
      req.body.tags !== undefined &&
      req.body.tags !== null &&
      req.body.tags !== ""
    ) {
      const existingTag = await models.Tags.findOne({
        where: { id: +req.body.tags, deletedAt: null },
      });

      req.body.tags = existingTag.value;
    } else {
      req.body.tags = "";
    }

    req.body = {
      ...req.body,
      project_context: {
        project_id: isModuleExist.project.id,
        module_id: isModuleExist.id,
        project_name: isModuleExist.project.name,
        module_name: isModuleExist.name,
      },
    };

    let response;

    try {
      response = await axios.post(
        `${fastApiBaseUrl}/api/test-cases/generate`,
        req.body
      );
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      let errorMessage;

      if (typeof detail === "string") {
        errorMessage = detail;
      } else if (typeof detail?.message === "string") {
        errorMessage = detail.message;
      } else {
        errorMessage = "Unexpected FastAPI error";
      }

      await models.AuditTrail.create({
        actionType: "AITestCaseError",
        actionMadeBy: req.user.id,
        actionTakenFor: req.user.id,
        oldEmail: null,
        newEmail: null,
        actionReason: errorMessage || "FastAPI generation error",
      });

      return handleError(
        res,
        _getError(errorMessage),
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Generate Test Case"
      );
    }

    return handleSuccess(
      res,
      "Generate test case successfully",
      response.data,
      {},
      _statuscode.SUCCESS,
      "Generate Test Case"
    );
  } catch (err: unknown) {
    console.error("Error calling FastAPI:", err);

    await models.AuditTrail.create({
      actionType: "AITestCaseError",
      actionMadeBy: req.user.id,
      actionTakenFor: req.user.id,
      oldEmail: null,
      newEmail: null,
      actionReason:
        err instanceof Error ? err.message : "FastAPI generation error",
    });

    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Generate Test Case"
    );
  }
};

export const generateUIAutomationCode = async (req: Request, res: Response) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;
    let response;
    console.log("req.body", req.body);
    try {
      response = await axios.post(
        `${fastApiBaseUrl}/api/playwright/generate-llm`,
        req.body
      );
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      let errorMessage;

      if (typeof detail === "string") {
        errorMessage = detail;
      } else if (typeof detail?.message === "string") {
        errorMessage = detail.message;
      } else {
        errorMessage = "Unexpected FastAPI error";
      }

      await models.AuditTrail.create({
        actionType: "AITestCaseError",
        actionMadeBy: req.user.id,
        actionTakenFor: req.user.id,
        oldEmail: null,
        newEmail: null,
        actionReason: errorMessage || "FastAPI generation error",
      });

      return handleError(
        res,
        _getError(errorMessage),
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Generate UI Automation Code"
      );
    }

    return handleSuccess(
      res,
      "Generate UI Automation Code successfully",
      response.data,
      {},
      _statuscode.SUCCESS,
      "Generate UI Automation Code"
    );
  } catch (err: unknown) {
    console.error("Error calling FastAPI:", err);

    await models.AuditTrail.create({
      actionType: "AITestCaseError",
      actionMadeBy: req.user.id,
      actionTakenFor: req.user.id,
      oldEmail: null,
      newEmail: null,
      actionReason:
        err instanceof Error ? err.message : "FastAPI generation error",
    });

    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Generate UI Automation Code"
    );
  }
};

export const saveGeneratedTestCase = async (req: Request, res: Response) => {
  try {
    const body: GeneratedTestCaseRequest = req.body;

    const isTestcaseExist = await models.TestCase.findOne({
      where: {
        title: body.title,
        deletedAt: null,
        moduleId: body.moduleId,
      },
    });

    if (isTestcaseExist) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Generate Test Case"
      );
    }

    const existingModule = await models.Modules.findOne({
      where: {
        id: +body.moduleId,
        deletedAt: null,
      },
      include: [{ model: models.Projects, as: "project" }],
    });

    const countTestCase = await models.TestCase.findAndCountAll({
      where: {
        projectId: +existingModule.project.id,
        deletedAt: null,
      },
      order: [["id", "DESC"]],
    });

    if (!existingModule) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Generate Test Case"
      );
    }

    const initials = existingModule.project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    const tempName = `${initials}-TC-temp`;

    const testCase = await models.TestCase.create({
      ...body,
      testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI,
      moduleId: +existingModule.id,
      projectId: +existingModule.project.id,
      testCaseIdentifier: tempName,
      createdBy: +req.user.id,
    });

    let finalName: string;
    let moduleCode, scenarioCode;
    moduleCode = existingModule.name.substring(0, 3).toUpperCase();

    const length = Math.floor(Math.random() * 2) + 2;
    scenarioCode = "";
    for (let i = 0; i < length; i++) {
      scenarioCode +=
        CONSTANT.letters[Math.floor(Math.random() * CONSTANT.letters.length)];
    }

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
    testCase.testCaseIdentifier = finalName;
    await testCase.save();

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_CREATION_SUCCESS,
      testCase,
      {},
      _statuscode.SUCCESS,
      "Generate Test Case"
    );
  } catch (error) {
    console.error("Error in Generate Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Generate Test Case"
    );
  }
};

export const acceptanceTestCase = async (req: Request, res: Response) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;

    let response;

    try {
      response = await axios.post(
        `${fastApiBaseUrl}/api/refine-acceptance-criteria`,
        req.body
      );
    } catch (err: any) {
      const detail = err?.response?.data?.detail;

      return handleError(
        res,
        _getError(detail?.message),
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Refine Acceptance Criteria"
      );
    }
    return handleSuccess(
      res,
      "Refine Acceptance Criteria Executed successfully",
      response.data,
      {},
      _statuscode.SUCCESS,
      "Refine Acceptance Criteria"
    );
  } catch (error: any) {
    console.error("API call failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to call external API",
      error: error?.response?.data || error.message,
    });
  }
};
