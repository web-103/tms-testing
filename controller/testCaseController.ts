import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  getClient,
  isAccessibleRoute,
  SortOrder,
} from "../utils/helper";

import models from "../models/index";
import { TestCaseRequest, UpdateTestCaseRequest } from "../types/testcase";
import { PaginationParams } from "../types/plan";
import { getPagination, getPaginationData } from "../utils/pagination";
import { CONSTANT, PROJECT, USER, USERTYPES } from "../utils/constant";
import { Multer } from "multer";
import { col, fn, Op, where } from "sequelize";
import { UploadedFile } from "express-fileupload";
import { commonProjectQuery } from "./../services/commonQueryServices";
import { _upload, s3Instance } from "../utils/fileUpload";
import {
  CreateTestCaseResponse,
  DeleteTestCaseAttachementResponse,
  DeleteTestCaseResponse,
  ListTestCasesResponse,
  TestCaseWhereCondition,
  UpdateTestCaseResponse,
  ViewTestCaseResponse,
} from "../interfaces/testCase";
import { ErrorResponse } from "types/auth";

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

export const validateTestCaseLimit = async (
  clientId: number,
  req: any,
  res: Response,
  newTestCaseCount?: number
) => {
  if (req.user.userType === USERTYPES.SUPER_ADMIN) {
    return { exceeded: false };
  }

  let userIds: number[] = [clientId];

  const allUsers = await models.Users.findAll({
    where: {
      clientId: clientId.toString(),
      deletedAt: null,
    },
    attributes: ["id"],
  });

  const allUserIds = allUsers.map((u) => u.id);
  userIds = [...userIds, ...allUserIds];

  if (req.user.userType === USERTYPES.ADMIN) {
    clientId = await getClient(req);
  }

  const loggedInUser = await models.Users.findByPk(clientId, {
    include: [
      {
        model: models.UserPlans,
        as: "userPlans",
        required: false,
        where: { deletedAt: null },
        include: [
          {
            model: models.Plan,
            as: "plan",
            required: false,
            where: { deletedAt: null },
          },
        ],
      },
    ],
  });

  if (!loggedInUser?.userPlans?.length) {
    return { exceeded: false };
  }

  const userPlan = loggedInUser.userPlans[0];

  const accessModules = userPlan.accessModules ?? {};
  const testCaseLimit = accessModules?.TestCases ?? 0;

  let checkTestCaseCount = await models.TestCase.count({
    where: {
      deletedAt: null,
      createdBy: { [Op.in]: userIds },
    },
  });

  if (newTestCaseCount) {
    checkTestCaseCount += newTestCaseCount;
  }

  if (checkTestCaseCount >= testCaseLimit && testCaseLimit !== "unlimited") {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${testCaseLimit} test cases. ` +
        `You already have ${checkTestCaseCount}, and importing ${newTestCaseCount} more will exceed your limit.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create Test Case"
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

export const createTestCase = async (
  req: Request<{}, {}, TestCaseRequest>,
  res: Response<CreateTestCaseResponse | ErrorResponse>
) => {
  try {
    const clientId = req.user.id;

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const { exceeded } = await validateTestCaseLimit(+clientId, req, res);
      if (exceeded) return;
    } else if (
      req.user.userType === USERTYPES.QA ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const loggedInUser = await models.Users.findByPk(+clientId, {});
      const { exceeded } = await validateTestCaseLimit(
        +loggedInUser.clientId,
        req,
        res
      );
      if (exceeded) return;
    }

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
      {},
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

    const projectWhereCondition = {
      id: projectId,
      deletedAt: null,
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
      attributes: [
        "id",
        "description",
        "expectedOutcome",
        "title",
        "status",
        "testCaseType",
        "testCaseIdentifier",
      ],
      include: [
        {
          model: models.Projects,
          as: "projects",
          attributes: ["id"],
        },
        {
          model: models.Modules,
          as: "modules",
          required: false,
          // attributes: { exclude: ["updatedAt", "deletedAt"] },
          attributes: ["id"],
        },
        {
          model: models.Users,
          as: "users",
          attributes: ["email", "firstName", "lastName", "uniqueIdentifier"],
        },
        {
          model: models.PlaywrightScript,
          as: "playwrightScript",
          attributes: ["id"],
          required: false,
          where: {
            deletedAt: null,
          },
        },
      ],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    const rowsWithFlag = testCases.rows.map((tc) => {
      const plain = tc.get({ plain: true });
      return {
        ...plain,
        automated: !!plain.playwrightScript,
      };
    });

    handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASES_FETCH_SUCCESS,
      getPaginationData(
        { count: testCases.count, rows: rowsWithFlag },
        +page,
        limit
      ),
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
  req: Request<{ projectId: string }, {}, {}, PaginationParams>,
  res: Response<ListTestCasesResponse | ErrorResponse>
) => {
  try {
    const { page, size, moduleId, search } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: TestCaseWhereCondition = {
      deletedAt: null,
      projectId: +req.params.projectId,
    };

    if (moduleId) {
      const moduleIds = Array.isArray(moduleId)
        ? moduleId.map(Number)
        : String(moduleId)
            .split(",")
            .map((id) => Number(id.trim()))
            .filter((id) => !isNaN(id));

      if (moduleIds.length > 0) {
        whereCondition.moduleId = { [Op.in]: moduleIds };
      }
    }

    if (search && search.trim() !== "") {
      Object.assign(whereCondition, {
        [Op.or]: [{ testCaseIdentifier: { [Op.iLike]: `%${search}%` } }],
      });
    }

    if (req.query.status) {
      whereCondition.status = req.query.status;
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

export const viewTestCase = async (
  req: Request<{ id: string }>,
  res: Response<ViewTestCaseResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const projectId = req.query.projectId;

    const isAccess = await isAccessibleRoute(req.user, +projectId);

    if (!isAccess) {
      return handleError(
        res,
        USER.USER_NOT_HAVE_ACCESS_PROJECT,
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Get Dashboard Project Counts"
      );
    }

    let whereCondition = {};

    whereCondition = {
      deletedAt: null,
    };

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

export const updateTestCase = async (
  req: Request<{ id: string }, {}, UpdateTestCaseRequest>,
  res: Response<UpdateTestCaseResponse | ErrorResponse>
) => {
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

    const whereCondition = {
      id: testCaseToUpdate.projectId,
      deletedAt: null,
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

export const deleteTestCaseAttachment = async (
  req: Request<{ testCaseId: string; imageId: string }, {}, {}>,
  res: Response<DeleteTestCaseAttachementResponse | ErrorResponse>
) => {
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
        CONSTANT.TEST_CASE.TEST_CASE_ATTACHMENT_NOT_FOUND,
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
        CONSTANT.TEST_CASE.TEST_CASE_ATTACHMENT_DELETE_SUCCESS,
        {},
        {},
        _statuscode.SUCCESS,
        "Delete Test Case Attachment"
      );
    } catch (s3Error) {
      console.error("S3 deletion failed:", s3Error);
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_ATTACHMENT_DELETE_FAIL,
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

export const deleteTestCase = async (
  req: Request<{ id: string }, {}, {}>,
  res: Response<DeleteTestCaseResponse | ErrorResponse>
) => {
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

    const whereCondition = {
      id: testCase.projectId,
      deletedAt: null,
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

export const multipleTestCaseDelete = async (
      req:Request<{} , {} , { Id:string },{}>,
      res:Response<DeleteTestCaseResponse | ErrorResponse>
)=>{
  try{
      const { Id } = req.body;
      const Ids = Id.split(',');
    
      const testCase = await models.TestCase.findAll({
      where: {
        id:{ [Op.in]: Ids },
        deletedAt: null,
      },
      });

      console.log(testCase)
      if (testCase.length === 0) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Test Case"
        );
      }
      const testcasesprojectIds=testCase.map((test)=>test.projectId);

    const whereCondition = {
      id:{ [Op.in]:testcasesprojectIds},
      deletedAt: null,
    };

    const project = await models.Projects.findAll({
      where: whereCondition,
    });

    if (project.length === 0) {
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
        where: { id: { [Op.in] : Ids } },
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
}
