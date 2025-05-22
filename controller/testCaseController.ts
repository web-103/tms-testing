import e, { NextFunction, Request, Response } from "express";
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
import { CONSTANT, USERTYPES } from "../utils/constant";
import fs from "fs";
import multer from "multer";
import { importQueue } from "../services/importQueueService";
import { Multer } from "multer";
import path from "path";
import { col, fn, Op, where } from "sequelize";
import axios from "axios";

declare global {
  namespace Express {
    interface Request {
      file?: Multer.File;
      files?: { [fieldname: string]: Multer.File[] };
    }
  }
}

export const createTestCase = async (req: Request, res: Response) => {
  try {
    const body: TestCaseRequest = req.body;

    const normalizedName = body.title.toLowerCase();

    const isTestcaseExist = await models.TestCase.findOne({
      where: {
        [Op.and]: [
          where(fn("lower", col("title")), normalizedName),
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
    const existingTestSuite = await models.TestSuites.findOne({
      where: {
        id: body.testSuiteId,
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

    const testSuitesCount = await models.TestCase.findAndCountAll({
      where: {
        testSuiteId: +body.testSuiteId,
        deletedAt: null,
      },
    });

    if (!existingTestSuite) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Create Test Case"
      );
    }

    const initials = existingTestSuite.modules.project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    const tempName = `${initials}-TC-temp`;

    const testCase = await models.TestCase.create({
      ...body,
      moduleId: +existingTestSuite.modules.id,
      projectId: +existingTestSuite.modules.project.id,
      testCaseIdentifier: tempName,
      testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.MANUAL,
      createdBy: +req.user.id,
    });

    const finalName = `${initials}-TC-${testSuitesCount.count + 1}`;

    testCase.testCaseIdentifier = finalName;
    await testCase.save();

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
      isActive,
      isCompleted,
      project,
      module,
      testSuite,
    } = req.query;

    const { limit, offset } = getPagination(page, size);

    const whereCondition: any = {
      deletedAt: null,
      "$projects.deleted_at$": null,
    };

    if (isActive !== undefined) {
      whereCondition.isActive = isActive === "true";
    }

    if (isCompleted !== undefined) {
      whereCondition.isCompleted = isCompleted === "true";
    }

    if (project) {
      whereCondition.projectId = project;
    }

    if (module) {
      whereCondition.moduleId = module;
    }

    if (testSuite) {
      whereCondition.testSuiteId = testSuite;
    }

    if (typeof search === "string" && search !== "") {
      const searchValue = createSearchCondition(search, [
        "title",
        "description",
        "notes",
        "testCaseIdentifier",
        "$projects.name$",
        "$users.firstName$",
        "$users.email$",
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
          attributes: ["email", "firstName", "lastName"],
        },
        {
          model: models.TestSuites,
          as: "testSuite",
          attributes: ["id", "name"],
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

export const viewTestCase = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const whereCondition = {
      deletedAt: null,
      [Op.or]: [
        { createdBy: req.user.id },
        {
          assignUser: {
            [Op.contains]: [req.user.id],
          },
        },
      ],
    };

    const testCase = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: [
        {
          model: models.TestSuites,
          as: "testSuite",
          where: { deletedAt: null },
          include: [
            {
              model: models.Modules,
              as: "modules",
              required: true,
              include: [
                {
                  model: models.Projects,
                  as: "project",
                  exclude: ["assignUser"],
                  where: whereCondition,
                },
              ],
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

    const { id } = req.params;
    const userId = req.user?.id;

    const testCaseToUpdate = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: getTestCaseAccessInclude(userId),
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

    if (body.testSuiteId !== undefined) {
      const existingTestSuite = await models.TestSuites.findOne({
        where: {
          id: body.testSuiteId,
          deletedAt: null,
        },
      });

      if (!existingTestSuite) {
        return handleError(
          res,
          CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
          req.body,
          {},
          _statuscode.NOT_FOUND,
          "Create Test Case"
        );
      }
    }

    const [affectedCount, [updatedTestCase]] = await models.TestCase.update(
      { ...body, updatedAt: new Date() },
      {
        where: { id: +id, deletedAt: null },
        returning: true,
      }
    );

    if (affectedCount === 0) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Test Case"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_UPDATE_SUCCESS,
      updatedTestCase,
      {},
      _statuscode.SUCCESS,
      "Update Test Case"
    );
  } catch (error) {
    console.error("Error in Create Test Case:", error);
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

export const deleteTestCase = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const testCase = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: getTestCaseAccessInclude(req.user?.id),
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

export function getTestCaseAccessInclude(userId: string | number) {
  const TestCaseAccessCondition = {
    deletedAt: null,
    [Op.or]: [
      { createdBy: userId },
      {
        assignUser: {
          [Op.contains]: [userId],
        },
      },
    ],
  };

  return [
    {
      model: models.Projects,
      as: "projects",
      where: TestCaseAccessCondition,
      required: true,
    },
  ];
}

// Configure multer for file upload
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `upload-${simpleUniqueId()}${ext}`);
    },
  }),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    const validMimeTypes = [
      "text/csv",
      "application/vnd.ms-excel", // Older Excel
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // XLSX
    ];

    const validExtensions = [".csv", ".xlsx"];
    const fileExt = path.extname(file.originalname).toLowerCase();

    if (
      validMimeTypes.includes(file.mimetype) ||
      validExtensions.includes(fileExt)
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only CSV and Excel (XLSX) files are allowed"));
    }
  },
});

// Wrapper middleware to handle Multer errors
const handleMulterErrors = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  upload.single("csvFile")(req, res, (err: any) => {
    if (err) {
      let errorMessage = CONSTANT.TEST_CASE.FILE_UPLOAD_ERROR;
      let statusCode = _statuscode.BAD_REQUEST;

      if (err.code === "LIMIT_FILE_SIZE") {
        errorMessage = CONSTANT.TEST_CASE.FILE_SIZE_LIMIT_EXCEEDED;
      } else if (err.message.includes("allowed")) {
        errorMessage = err.message;
      } else if (err instanceof multer.MulterError) {
        errorMessage = `${CONSTANT.TEST_CASE.FILE_UPLOAD_ERROR}: ${err.message}`;
      } else {
        statusCode = _statuscode.SERVER_ERROR;
        errorMessage = CONSTANT.INTERNAL_SERVER_ERROR;
      }

      return handleError(res, errorMessage, {}, {}, statusCode, "File Upload");
    }
    next();
  });
};

export const importTestCasesFromCSV = [
  handleMulterErrors,
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return handleError(
          res,
          CONSTANT.TEST_CASE.FILE_NOT_FOUND,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          "Import Test Cases"
        );
      }

      if (!req.user?.id) {
        // Clean up the uploaded file if authentication fails
        if (req.file.path) fs.unlinkSync(req.file.path);
        return handleError(
          res,
          "Authentication required",
          {},
          {},
          _statuscode.UNAUTHORIZED,
          "Import Test Cases"
        );
      }

      // Add job to queue
      const jobId = await importQueue.addJob(
        req.file.path,
        req.user.id,
        req.file.originalname
      );

      const jobResult = await importQueue.waitForJobCompletion(jobId, 30000); // 30s timeout

      if (jobResult.status === "completed") {
        return handleSuccess(
          res,
          "File processed successfully",
          {
            importedCount: jobResult.result.importedCount,
            errorCount: jobResult.result.errorCount,
            errors: jobResult.result.errors,
            fileName: req.file.originalname,
          },
          {},
          _statuscode.SUCCESS,
          "Import Test Cases"
        );
      } else {
        return handleError(
          res,
          jobResult.error || "File processing failed",
          {
            errorCount: jobResult.result?.errorCount || 0,
            errors: jobResult.result?.errors || [],
          },
          {},
          _statuscode.BAD_REQUEST,
          "Import Test Cases"
        );
      }
    } catch (error) {
      // Clean up file if it exists
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      console.error(CONSTANT.TEST_CASE.FILE_UPLOAD_FAILED, errorMessage);

      return handleError(
        res,
        errorMessage,
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Import Test Cases"
      );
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
    return handleSuccess(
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

function simpleUniqueId() {
  return `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
}

export const generateTestCase = async (req: Request, res: Response) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;

    const existingTestSuits = await models.TestSuites.findOne({
      where: {
        id: +req.body.project_context.suite_id,
        deletedAt: null,
      },
    });

    if (!existingTestSuits) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Generate Test Case"
      );
    }

    const isModuleExist = await models.Modules.findOne({
      where: {
        id: existingTestSuits.moduleId,
        deletedAt: null,
      },
      include: [{ model: models.Projects, as: "project" }],
    });

    if (!isModuleExist) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Generate Test Case"
      );
    }

    if (req.body.tags !== undefined) {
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
        suite_id: existingTestSuits.id,
        project_id: isModuleExist.project.id,
        module_id: isModuleExist.id,
        project_name: isModuleExist.project.name,
        module_name: isModuleExist.name,
        suite_name: existingTestSuits.name,
      },
    };

    const response = await axios.post(
      `${fastApiBaseUrl}/api/test-cases/generate`,
      req.body
    );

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

export const saveGeneratedTestCase = async (req: Request, res: Response) => {
  try {
    const body: GeneratedTestCaseRequest = req.body;

    const isTestcaseExist = await models.TestCase.findOne({
      where: {
        title: body.title,
        deletedAt: null,
        testSuiteId: body.testSuiteId,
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

    const existingTestSuite = await models.TestSuites.findOne({
      where: {
        id: +body.testSuiteId,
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

    const testSuitesCount = await models.TestCase.findAndCountAll({
      where: {
        testSuiteId: +body.testSuiteId,
        deletedAt: null,
      },
    });

    if (!existingTestSuite) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Generate Test Case"
      );
    }

    const initials = existingTestSuite.modules.project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    const tempName = `${initials}-TC-temp`;

    const testCase = await models.TestCase.create({
      ...body,
      testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI,
      moduleId: +existingTestSuite.modules.id,
      projectId: +existingTestSuite.modules.project.id,
      testCaseIdentifier: tempName,
      createdBy: +req.user.id,
    });

    const finalName = `${initials}-TC-${testSuitesCount.count + 1}`;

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
