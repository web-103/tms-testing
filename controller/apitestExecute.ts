import { Request, Response } from "express";
import {
  AssignTestRunnerTestCasesResponse,
  CreateTestRunnerResponse,
  CreateTestRunnerResultRequest,
  CreateTestRunnerResultResponse,
  CreateTestRunnerTestCase,
  CreateTestRunnerTestCaseHistoryResponse,
  DeleteTestRunnerResponse,
  DeleteTestRunnerResultResponse,
  GetTestRunnerDetailsResponse,
  GetTestRunnerResultByIdResponse,
  GetTestRunnerResultListResponse,
  GetTestRunnersResponse,
  GetTestRunnerWithTestCasesResponse,
  TestRunnerRequest,
  UpdateTestCaseStatusRequest,
  UpdateTestCaseStatusResponse,
  UpdateTestRunnerResponse,
} from "./../interfaces/testRunner";
import { Op, Sequelize, WhereOptions } from "sequelize";
import {
  CONSTANT,
  MIDDLEWARE,
  PROJECT,
  TestCaseStatus,
  USER,
  USERTYPES,
  allowedTestCaseType,
} from "./../utils/constant";
import {
  _statuscode,
  buildJiraRichBody,
  createUniqueIdentifier,
  generateTestRunnerPdf,
  getClient,
  isAccessibleRoute,
  SortOrder,
  uploadPdfToJira,
} from "./../utils/helper";
import { handleError, handleSuccess } from "./../utils/responseHandler";
import models from "./../models";
import { getPagination, getPaginationData } from "./../utils/pagination";
import axios from "axios";
import { decrypt } from "../config/decrypt";
import { UploadedFile } from "express-fileupload";
import { _upload } from "../utils/fileUpload";
import { commonProjectQuery } from "../services/commonQueryServices";
import { ErrorResponse } from "types/projects";

export const validateTestRunnerLimit = async (
  clientId: number,
  req: any,
  res: Response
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
  const testRunnerLimit = accessModules?.TestSuites ?? 0;

  const checkTestRunnerCount = await models.TestRunner.count({
    where: {
      deletedAt: null,
      createdBy: { [Op.in]: userIds },
    },
  });

  if (
    checkTestRunnerCount >= testRunnerLimit &&
    testRunnerLimit !== "unlimited"
  ) {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${testRunnerLimit} test suites. Please upgrade your plan to add more test runners.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create Test Case"
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

export const createTestRunner = async (
  req: Request<{}, {}, TestRunnerRequest>,
  res: Response<CreateTestRunnerResponse | ErrorResponse>
) => {
  try {
    const { name, projectId, testCaseIds, jiraTickets } = req.body;
    const userId = req.user.id;

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const { exceeded } = await validateTestRunnerLimit(+userId, req, res);
      if (exceeded) return;
    } else if (
      req.user.userType === USERTYPES.QA ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const loggedInUser = await models.Users.findByPk(+userId, {});
      const { exceeded } = await validateTestRunnerLimit(
        +loggedInUser.clientId,
        req,
        res
      );
      if (exceeded) return;
    }

    // Check if project exists
    const project = await models.Projects.findOne({
      where: {
        id: projectId,
        deletedAt: null,
      },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Project not found"
      );
    }
    const client = await models.Users.findOne({
      where: {
        id: userId,
        deletedAt: null,
      },
    });

    // Check for existing collection with the same name
    const existing = await models.TestRunner.findOne({
      where: {
        name,
        projectId,
        clientId: client.clientId ?? userId,
        deletedAt: null,
      },
    });

    if (existing) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_EXIST,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Test Runner already exists"
      );
    }

    // Create the collection
    const newCollection = await models.TestRunner.create({
      name,
      projectId: projectId,
      clientId: client.clientId ?? userId,
      createdBy: userId,
      jiraTickets: jiraTickets,
      createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
    });

    const clientIdentify = await createUniqueIdentifier(
      "test_runner",
      newCollection.id
    );
    newCollection.uniqueIdentifier = clientIdentify;
    newCollection.save();
    for (const testCaseId of testCaseIds) {
      await models.TestRunnerTestCase.create({
        testCaseId,
        testRunnerId: newCollection.id,
        createdBy: userId,
        createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
        updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      });
    }

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_CREATE_SUCCESS,
      {},
      {},
      _statuscode.CREATED,
      "Test Runner New Collection"
    );
  } catch (err: any) {
    console.error("Error creating collection:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Create New Test Runner`,
      req.body,
      {},
      _statuscode.ERROR,
      "Create New Test Runner"
    );
  }
};

export const updateTestRunner = async (
  req: Request<{ id: string }, {}, TestRunnerRequest>,
  res: Response<UpdateTestRunnerResponse | ErrorResponse>
) => {
  try {
    const { name, projectId, testCaseIds, jiraTickets } = req.body;
    const { id } = req.params;
    const userId = req.user.id;

    // Check if project exists
    const project = await models.Projects.findOne({
      where: {
        id: projectId,
        deletedAt: null,
      },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Project not found"
      );
    }
    const client = await models.Users.findOne({
      where: {
        id: userId,
        deletedAt: null,
      },
    });

    // Check for existing collection with the same name
    const existing = await models.TestRunner.findOne({
      where: {
        name,
        projectId,
        clientId: client.clientId ?? userId,
        deletedAt: null,
        id: { [Op.ne]: id },
      },
    });

    if (existing) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_EXIST,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Test Runner already exists"
      );
    }

    const testRunner = await models.TestRunner.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!testRunner) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Test Runner not found"
      );
    }

    // Create the collection
    await testRunner.update({
      name,
      projectId,
      createdBy: userId,
      clientId: client.clientId ?? userId,
      jiraTickets: jiraTickets,
      updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
    });

    // Remove old assigned test cases
    const existingAssignments = await models.TestRunnerTestCase.findAll({
      where: { testRunnerId: id },
      attributes: ["testCaseId"],
      raw: true,
    });

    const existingTestCaseIds = existingAssignments.map((row) =>
      Number(row.testCaseId)
    );
    const incomingTestCaseIds = testCaseIds.map(Number);

    const newTestCaseIdsSet = new Set(incomingTestCaseIds);
    const existingTestCaseIdsSet = new Set(existingTestCaseIds);

    const testCasesToAdd = incomingTestCaseIds.filter(
      (tid) => !existingTestCaseIdsSet.has(tid)
    );
    const testCasesToRemove = existingTestCaseIds.filter(
      (tid) => !newTestCaseIdsSet.has(tid)
    );

    // Step 4: Delete only those no longer included in the payload
    if (testCasesToRemove.length > 0) {
      await models.TestRunnerTestCase.destroy({
        where: {
          testRunnerId: id,
          testCaseId: { [Op.in]: testCasesToRemove }, // Correct use of Op.in
        },
      });
    }

    // Step 5: Bulk create new ones
    if (testCasesToAdd.length > 0) {
      const newAssignments = testCasesToAdd.map((testCaseId) => ({
        testRunnerId: id,
        testCaseId,
        createdBy: userId,
        createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
        updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      }));

      await models.TestRunnerTestCase.bulkCreate(newAssignments);
    }
    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.OK,
      "Update Test Runner"
    );
  } catch (err: any) {
    console.error("Error updating test runner:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Update Test Runner`,
      req.body,
      {},
      _statuscode.ERROR,
      "Update Test Runner"
    );
  }
};

export const deleteTestRunner = async (
  req: Request<{ id: string }>,
  res: Response<DeleteTestRunnerResponse | ErrorResponse>
) => {
  const { id } = req.params;

  try {
    // Check if test runner exists
    const testRunner = await models.TestRunner.findOne({
      where: {
        id,
      },
    });

    if (!testRunner) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Test Runner not found"
      );
    }

    // Soft delete assigned test cases
    await models.TestRunnerTestCase.update(
      { deletedAt: new Date() },
      {
        where: {
          testRunnerId: id,
        },
      }
    );

    // Soft delete test runner
    await models.TestRunner.update(
      { deletedAt: new Date() },
      {
        where: {
          id,
        },
      }
    );

    return handleSuccess(
      res,
     CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_DELETE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Delete Test Runner"
    );
  } catch (err: any) {
    console.error("Error deleting Test Runner:", err);
    return handleError(
      res,
      CONSTANT.INTERNAL_SERVER_ERROR,
      {},
      err,
      _statuscode.ERROR,
      "Delete Test Runner"
    );
  }
};

export const getTestRunners = async (
  req: Request<{}, {}, { projectId: number; clientId: number }>,
  res: Response<GetTestRunnersResponse | ErrorResponse>
) => {
  try {
    const { projectId } = req.query;

    if (!projectId) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_EXECUTE_MISSING_PARAMETERS_PROJECTID_CLIENTID,
        req.query,
        {},
        _statuscode.BAD_REQUEST,
        "Missing Query Parameters"
      );
    }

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

    let commonQuery;
    let whereCondition = {};

    if (req.user.userType !== USERTYPES.SUPER_ADMIN) {
      if (req.user.userType === USERTYPES.ADMIN) {
        const loggedInuser = await models.Users.findByPk(+req.user.id, {
          attributes: ["id", "clientId"],
        });

        commonQuery = await commonProjectQuery(loggedInuser.clientId);

        whereCondition = {
          deletedAt: null,
          ...commonQuery,
        };
      } else {
        commonQuery = await commonProjectQuery(req.user.id);
        whereCondition = {
          deletedAt: null,
          ...commonQuery,
        };
      }
    } else {
      whereCondition = {
        deletedAt: null,
      };
    }

    const isAccessed = await models.Projects.findOne({
      where: {
        id: +projectId,
        ...whereCondition,
      },
    });

    if (!isAccessed) {
      return handleError(
        res,
        MIDDLEWARE.UNAUTHORIZED,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        MIDDLEWARE.UNAUTHORIZED
      );
    }

    const testRunners = await models.TestRunner.findAll({
      where: {
        projectId: +projectId,
        deletedAt: null,
      },
      attributes: ["id", "name"],
      order: [["name", "ASC"]],
    });

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_FETCH_SUCCESS,
      testRunners,
      {},
      _statuscode.SUCCESS,
      "Get Test Runners"
    );
  } catch (err: any) {
    console.error("Error fetching test runners:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Get Test Runners`,
      req.query,
      {},
      _statuscode.ERROR,
      "Get Test Runners"
    );
  }
};

export const getTestRunnerDetails = async (
  req: Request<{ id: string }, {}, {}>,
  res: Response<GetTestRunnerDetailsResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const testRunner = await models.TestRunner.findOne({
      where: {
        id: +id,
      },
      include: [
        {
          model: models.TestRunnerTestCase,
          attributes: ["testCaseId"],
          where: {
            deletedAt: null,
          },
          include: [
            {
              model: models.TestCase,
              where: {
                deletedAt: null,
              },
            },
          ],
        },
        {
          model: models.Users,
          attributes: ["id", "firstName", "lastName"],
        },
      ],
    });

    if (!testRunner) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        req.params,
        {},
        _statuscode.NOT_FOUND,
        "Get Test Runner"
      );
    }

    const testCases = testRunner.TestRunnerTestCaseModels.map((t: any) => ({
      id: t.testCaseId,
      moduleId: t.TestCaseModel?.moduleId || null,
    }));

    const moduleIds = [
      ...new Set(testCases.map((tc) => Number(tc.moduleId)).filter(Boolean)),
    ];

    const result = {
      id: testRunner.id,
      name: testRunner.name,
      projectId: testRunner.projectId,
      clientId: testRunner.clientId,
      createdAt: testRunner.createdAt,
      updatedAt: testRunner.updatedAt,
      testCaseIds: testRunner.TestRunnerTestCaseModels.map(
        (t: any) => t.testCaseId
      ),
      moduleIds: moduleIds,
      createdBy: `${testRunner.UserModel.firstName} ${testRunner.UserModel.lastName}`,
      jiraTickets: testRunner.jiraTickets,
    };

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_FETCH_SUCCESS,
      result,
      {},
      _statuscode.SUCCESS,
      "Get Test Runner Details"
    );
  } catch (err: any) {
    console.error("Error fetching test runners:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Get Test Runners`,
      req.query,
      {},
      _statuscode.ERROR,
      "Get Test Runners"
    );
  }
};

export const assignTestRunnerTestCases = async (
  req: Request<{}, {}, CreateTestRunnerTestCase>,
  res: Response<AssignTestRunnerTestCasesResponse | ErrorResponse>
) => {
  try {
    const { testRunnerId, testCaseId } = req.body;
    const userId = req.user.id;
    // Validate input
    if (!testRunnerId || !testCaseId) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_TESTRUNNERID_AND_TESTCASEID_REQUIRED,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Invalid Input"
      );
    }

    // Check if test runner exists
    const testRunner = await models.TestRunner.findOne({
      where: { id: testRunnerId, deletedAt: null },
    });

    if (!testRunner) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Test Runner Not Found"
      );
    }

    const testCases = await models.TestCase.findOne({
      where: { id: testCaseId, deletedAt: null },
    });

    if (!testCases) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_CASES_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Test Cases Not Found"
      );
    }

    const newCollection = await models.TestRunnerTestCase.create({
      testCaseId,
      testRunnerId,
      createdBy: userId,
      createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
    });

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_CASES_ASSIGNED_SUCCESS,
      newCollection,
      {},
      _statuscode.CREATED,
      "Assign Test Cases"
    );
  } catch (err: any) {
    console.error("Error assigning test cases:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Assign Test Cases`,
      req.body,
      {},
      _statuscode.ERROR,
      "Assign Test Cases"
    );
  }
};

export const getTestRunnerWithTestCases = async (
  req: Request<{ testRunnerId: string }>,
  res: Response<GetTestRunnerWithTestCasesResponse | ErrorResponse>
) => {
  try {
    const testRunnerId = +req.params.testRunnerId;

    const existing = await models.TestRunner.findOne({
      where: {
        id: testRunnerId,
        deletedAt: null,
      },
    });

    if (!existing) {
      return handleError(
        res,
       CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Test Runner is not found"
      );
    }
    // Fetch the test runner and include its test cases
    const testRunner = await models.TestRunnerTestCase.findAll({
      where: {
        testRunnerId,
        deletedAt: null,
      },
      include: [
        {
          model: models.TestCase,
          attributes: ["id", "testCaseIdentifier", "title"],
          where: {
            deletedAt: null,
            status: allowedTestCaseType,
          },
        },
        {
          model: models.TestRunnerTestCaseHistory,
          as: "TestRunnerTestCaseHistory",
          required: false,
          // separate: true, // Fetches history in a separate query
          order: [["id", "DESC"]],
        },
      ],
      order: [["id", "ASC"]],
    });

    if (!testRunner) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        req.params,
        {},
        _statuscode.NOT_FOUND,
        "Test Runner Not Found"
      );
    }

    for (const runner of testRunner) {
      const histories = runner.TestRunnerTestCaseHistory;

      if (histories && histories.length > 0) {
        const filtered = histories.filter(
          (history) =>
            history.testCaseId == runner.testCaseId &&
            history.testRunnerId == runner.testRunnerId
        );

        if (filtered.length > 0) {
          const latest = filtered.reduce((max, curr) =>
            parseInt(curr.id) > parseInt(max.id) ? curr : max
          );

          // Add custom field to hold only the latest entry
          runner.dataValues.latestHistory = [latest];
        } else {
          runner.dataValues.latestHistory = [];
        }
      } else {
        runner.dataValues.latestHistory = [];
      }
    }
    const formattedResponse = testRunner.map((runner) => {
      const data = runner.get({ plain: true });
      return {
        ...data,
        TestRunnerTestCaseHistory: runner.dataValues.latestHistory,
      };
    });
    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_WITH_CASES_FETCH_SUCCESS,
      formattedResponse,
      {},
      _statuscode.SUCCESS,
      "Get Test Runner Details"
    );
  } catch (err: any) {
    console.error("Error fetching test runner with test cases:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Get Test Runner Details`,
      req.params,
      {},
      _statuscode.ERROR,
      "Get Test Runner Details"
    );
  }
};

export const updateTestCaseStatus = async (
  req: Request<{}, {}, UpdateTestCaseStatusRequest>,
  res: Response<UpdateTestCaseStatusResponse | ErrorResponse>
) => {
  try {
    const { id, status } = req.body;

    if (
      !id ||
      ![
        TestCaseStatus.PUBLISHED,
        TestCaseStatus.PASS,
        TestCaseStatus.FAIL,
        TestCaseStatus.BLOCKED,
        TestCaseStatus.SKIPPED,
      ].includes(status)
    ) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_EXECUTE_INVALID_REQUEST_ID_AND_STATUS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Invalid Input"
      );
    }

    const record = await models.TestRunnerTestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!record) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_OR_TEST_CASES_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Record Not Found"
      );
    }

    await record.update({
      testCaseStatus: status,
      updatedAt: new Date(),
    });

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_CASE_UPDATE_SUCCESS,
      record,
      {},
      _statuscode.SUCCESS,
      "Update Test Case Status"
    );
  } catch (err: any) {
    console.error("Error updating test case status:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Update Test Case Status`,
      req.body,
      {},
      _statuscode.ERROR,
      "Update Test Case Status"
    );
  }
};

export const createTestRunnerResult = async (
  req: Request<{}, {}, CreateTestRunnerResultRequest>,
  res: Response<CreateTestRunnerResultResponse | ErrorResponse>
) => {
  try {
    const { testRunnerId, timeZone } = req.body;
    const userId = req.user.id;
    // Validate input
    const testRunner = await models.TestRunner.findOne({
      where: {
        id: testRunnerId,
        deletedAt: null,
      },
    });

    if (!testRunner) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Invalid testRunnerId"
      );
    }

    // Check if test runner exists
    const total = await models.TestRunnerTestCase.count({
      where: {
        testRunnerId,
        deletedAt: null,
      },
      include: [
        {
          model: models.TestCase,
          where: {
            deletedAt: null,
          },
          required: true,
        },
      ],
    });

    const pass = await models.TestRunnerTestCase.count({
      where: {
        testRunnerId,
        testCaseStatus: TestCaseStatus.PASS,
        deletedAt: null,
      },
    });

    const fail = await models.TestRunnerTestCase.count({
      where: {
        testRunnerId,
        test_case_status: TestCaseStatus.FAIL,
        deletedAt: null,
      },
    });

    const blocked = await models.TestRunnerTestCase.count({
      where: {
        testRunnerId,
        test_case_status: TestCaseStatus.BLOCKED,
        deletedAt: null,
      },
    });

    const skipped = await models.TestRunnerTestCase.count({
      where: {
        testRunnerId,
        test_case_status: TestCaseStatus.SKIPPED,
        deletedAt: null,
      },
    });

    const projectDetails = await models.Projects.findOne({
      where: {
        id: testRunner.projectId,
        deletedAt: null,
      },
      include: [
        {
          model: models.JiraIntegration,
          as: "jiraIntegration",
          attributes: ["jiraProjectId"],
          required: false,
          where: {
            projectId: testRunner.projectId,
            deletedAt: null,
          },
        },
      ],
    });
    if (!projectDetails.jiraIntegration) {
      const result = await models.TestRunnerResult.create({
        createdBy: userId,
        testRunnerId,
        projectId: testRunner.projectId,
        totalTestCase: total,
        passTestCase: pass,
        failedTestCase: fail,
        blockedTestCase: blocked,
        skippedTestCase: skipped,
        createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
        updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      });

      const count = await models.TestRunnerResult.count({
        where: {
          projectId: testRunner.projectId,
          deletedAt: null,
        },
      });

      const clientIdentify = await createUniqueIdentifier(
        "test_runner_execute",
        count
      );
      result.uniqueIdentifier = clientIdentify;
      await result.save();

      await models.TestRunnerTestCaseHistory.update(
        {
          isSave: true,
        },
        {
          where: {
            testRunnerId: testRunnerId,
          },
        }
      );

      return handleSuccess(
        res,
       CONSTANT.API_TEST_EXECUTE.API_TEST_EXECUTE_RUN_AND_SAVE_SUCCESS,
        {},
        {},
        _statuscode.CREATED,
        "Create TestRunnerResult"
      );
    }
    const jiraConfig = await models.JiraIntegration.findOne({
      where: { projectId: testRunner.projectId, deletedAt: null },
    });

    const decryptedToken = decrypt(jiraConfig.jiraApiToken).data;

    const authHeader = {
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(`${jiraConfig.jiraEmail}:${decryptedToken}`).toString(
            "base64"
          ),
        "Content-Type": "application/json",
      },
    };

    let jiraError: string | null = null;

    try {
      await axios.get(
        `${jiraConfig.jiraBaseUrl}/rest/api/3/project/${jiraConfig.jiraProjectId}`,
        authHeader
      );
    } catch (err: any) {
      if (err.response?.status === 404) {
        console.error("Linked Jira project missing:", err);
        jiraError = "Linked Jira project does not exist.";
      } else {
        console.error("Error verifying Jira project:", err);
        jiraError = "Failed to verify Jira project before sending results.";
      }
    }

    try {
      const notRunTestcase = total - (pass + fail + blocked + skipped);

      const result = await models.TestRunnerResult.create({
        createdBy: userId,
        testRunnerId,
        projectId: testRunner.projectId,
        totalTestCase: total,
        passTestCase: pass,
        failedTestCase: fail,
        blockedTestCase: blocked,
        skippedTestCase: skipped,
        notRunTestcase,
        createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
        updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      });

      const count = await models.TestRunnerResult.count({
        where: { projectId: testRunner.projectId, deletedAt: null },
      });

      const clientIdentify = await createUniqueIdentifier(
        "test_runner_execute",
        count
      );
      result.uniqueIdentifier = clientIdentify;
      await result.save();

      await models.TestRunnerTestCaseHistory.update(
        { isSave: true },
        { where: { testRunnerId } }
      );

      if (projectDetails.jiraIntegration) {
        try {
          const jiraConfig = await models.JiraIntegration.findOne({
            where: { projectId: testRunner.projectId, deletedAt: null },
          });

          const decryptedToken = decrypt(jiraConfig.jiraApiToken).data;

          const authHeader = {
            headers: {
              Authorization:
                "Basic " +
                Buffer.from(
                  `${jiraConfig.jiraEmail}:${decryptedToken}`
                ).toString("base64"),
              "Content-Type": "application/json",
            },
          };

          await axios.get(
            `${jiraConfig.jiraBaseUrl}/rest/api/3/project/${jiraConfig.jiraProjectId}`,
            authHeader
          );

          const linkedTickets = testRunner.jiraTickets ?? [];
          const pdfBuffer = await generateTestRunnerPdf(
            projectDetails.name,
            result,
            testRunner.name,
            req.user.email,
            timeZone ?? "UTC"
          );

          for (const ticket of linkedTickets) {
            try {
              const attachmentUrl = await uploadPdfToJira(
                jiraConfig.jiraBaseUrl,
                ticket,
                pdfBuffer,
                authHeader
              );

              const body = buildJiraRichBody(
                projectDetails.name,
                result,
                testRunner.name,
                attachmentUrl,
                req.user.email
              );

              await axios.post(
                `${jiraConfig.jiraBaseUrl}/rest/api/${CONSTANT.JIRA.JIRA_REST_API_VERSION}/issue/${ticket}/comment`,
                { body },
                authHeader
              );
            } catch (err) {
              console.error("Error uploading PDF or commenting in Jira:", err);
              jiraError = "Jira upload/comment failed.";
            }
          }
        } catch (err) {
          console.error("Error in Jira integration:", err);
          jiraError = "Jira integration failed.";
        }
      }

      return handleSuccess(
        res,
        jiraError
          ? CONSTANT.API_TEST_EXECUTE.API_TEST_EXECUTE_RUN_SUCCESS_JIRA_INTEGRATION_FAIL
          : CONSTANT.API_TEST_EXECUTE.API_TEST_EXECUTE_RUN_AND_SAVE_SUCCESS,
        result,
        {},
        _statuscode.CREATED,
        "Create TestRunnerResult"
      );
    } catch (err: any) {
      console.error("Error creating test runner result:", err);
      return handleError(
        res,
        `${CONSTANT.INTERNAL_SERVER_ERROR} - Create TestRunnerResult`,
        req.body,
        {},
        _statuscode.ERROR,
        "Create TestRunnerResult"
      );
    }
  } catch (err: any) {
    console.error("Error creating test runner result:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Create TestRunnerResult`,
      req.body,
      {},
      _statuscode.ERROR,
      "Create TestRunnerResult"
    );
  }
};

export const getTestRunnerResult = async (
  req: Request<{ projectId: string }, {}, {}>,
  res: Response<GetTestRunnerResultListResponse | ErrorResponse>
) => {
  try {
    const { projectId } = req.params;
    const { page, size, search } = req.query;
    const { limit, offset } = getPagination(+page, +size);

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

    let whereCondition: WhereOptions = {
      projectId: +projectId,
      deletedAt: null,
    };

    let testRunnerInclude: any = {
      model: models.TestRunner,
      attributes: ["id", "name", "uniqueIdentifier"],
    };

    if (typeof search === "string" && search.trim() !== "") {
      const searchLower = `%${search.toLowerCase()}%`;

      whereCondition = {
        ...whereCondition,
        [Op.or]: [
          { uniqueIdentifier: { [Op.iLike]: searchLower } }, // on TestRunnerResult
          { "$TestRunnerModel.name$": { [Op.iLike]: searchLower } }, // on TestRunner
          {
            "$TestRunnerResultModel.unique_identifier$": {
              [Op.iLike]: searchLower,
            },
          },
        ],
      };
    }

    const project = await models.Projects.findOne({
      where: {
        id: projectId,
        deletedAt: null,
      },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Invalid project"
      );
    }

    // Check if test runner exists
    let orderby: any = [["createdAt", SortOrder.DESC]];
    const result = await models.TestRunnerResult.findAndCountAll({
      where: whereCondition,
      include: [testRunnerInclude],
      limit,
      offset,
      order: orderby,
    });

    // Add notRunTestcase to each row
    result.rows = result.rows.map((row: any) => {
      const data = row.toJSON();
      data.notRunTestcase =
        (data.totalTestCase ?? 0) -
        ((data.passTestCase ?? 0) +
          (data.failedTestCase ?? 0) +
          (data.skippedTestCase ?? 0) +
          (data.blockedTestCase ?? 0));
      return data;
    });

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_RESULT_CREATE_SUCCESS,
      getPaginationData({ ...result }, +page, limit),
      {},
      _statuscode.OK,
      "Create TestRunnerResult"
    );
  } catch (err: any) {
    console.error("Error creating test runner result:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Create TestRunnerResult`,
      req.body,
      {},
      _statuscode.ERROR,
      "Create TestRunnerResult"
    );
  }
};

export const getTestRunnerResultById = async (
  req: Request<{ id: string }, {}, {}>,
  res: Response<GetTestRunnerResultByIdResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const projectId = req.query.projectId;

    // Validate input
    if (!id || isNaN(Number(id))) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_INVALID_ID,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Get TestRunnerResult By ID"
      );
    }

    const testRunnerResult = await models.TestRunnerResult.findOne({
      where: {
        id: +id,
        deletedAt: null,
        projectId: projectId,
      },
      include: [
        {
          model: models.TestRunner,
          attributes: ["id", "name", "uniqueIdentifier"],
        },
        {
          model: models.Projects,
          as: "project",
          attributes: ["id", "name", "description"],
        },
        {
          model: models.Users,
          as: "user",
          attributes: ["id", "firstName", "lastName"],
        },
      ],
    });

    if (!testRunnerResult) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_RESULT_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Get TestRunnerResult By ID"
      );
    }

    const testRunnerTestCases = await models.TestRunnerTestCase.findAndCountAll(
      {
        where: {
          testRunnerId: +testRunnerResult.testRunnerId,
        },
        include: [
          {
            model: models.TestCase,
            attributes: ["id", "title", "description", "testCaseIdentifier"],
          },
        ],
        order: [["createdAt", "DESC"]],
      }
    );

    const result = testRunnerResult.toJSON();
    result.notRunTestcase =
      (result.totalTestCase ?? 0) -
      ((result.passTestCase ?? 0) +
        (result.failedTestCase ?? 0) +
        (result.skippedTestCase ?? 0) +
        (result.blockedTestCase ?? 0));

    const executionTime = new Date(result.createdAt);

    const mappedTestCases = await Promise.all(
      testRunnerTestCases.rows.map(async (tc) => {
        const testCase = tc.toJSON();
        const testrunnerTestCaseHistory =
          await models.TestRunnerTestCaseHistory.findAll({
            where: {
              testRunnerTestCaseId: tc.id,
              testRunnerId: +testCase.testRunnerId,
              testCaseId: testCase.testCaseId,
              deletedAt: null,
            },
            order: [["createdAt", "ASC"]],
          });

        let closestRecord = null;
        let minDiff = Infinity;

        testrunnerTestCaseHistory.forEach((record) => {
          const diff = Math.abs(
            new Date(executionTime).getTime() -
              new Date(record.createdAt).getTime()
          );
          if (diff < minDiff) {
            minDiff = diff;
            closestRecord = record;
          }
        });

        const latestStatus = closestRecord
          ? closestRecord.testCaseStatus
          : null;

        return {
          id: testCase.id,
          testCaseId: testCase.testCaseId,
          testCaseStatus: latestStatus,
          testCase: {
            id: testCase.TestCaseModel.id,
            title: testCase.TestCaseModel.title,
            description: testCase.TestCaseModel.description,
            testCaseIdentifier: testCase.TestCaseModel.testCaseIdentifier,
          },
          createdAt: testCase.createdAt,
          updatedAt: testCase.updatedAt,
          testrunnerTestCaseHistory,
        };
      })
    );
    result.testCases = mappedTestCases;
    result.totalTestCases = testRunnerTestCases.count;
    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_RESULT_FETCH_SUCCESS,
      result,
      {},
      _statuscode.OK,
      "Get TestRunnerResult By ID"
    );
  } catch (err: any) {
    console.error("Error retrieving test runner result:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Get TestRunnerResult By ID`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get TestRunnerResult By ID"
    );
  }
};

export const deleteTestRunnerResult = async (
  req: Request<{ id: string }, {}, {}>,
  res: Response<DeleteTestRunnerResultResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    // Check if result exists
    const result = await models.TestRunnerResult.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!result) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_RESULT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Invalid TestRunnerResult"
      );
    }

    // Soft delete by setting deletedAt
    await models.TestRunnerResult.update(
      { deletedAt: new Date() },
      {
        where: { id },
      }
    );

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_DELETE_SUCCESS,
      {},
      {},
      _statuscode.OK,
      "Delete TestRunnerResult"
    );
  } catch (err: any) {
    console.error("Error deleting test runner result:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Delete TestRunnerResult`,
      req.body,
      {},
      _statuscode.ERROR,
      "Delete TestRunnerResult"
    );
  }
};

export const createTestRunnerTestCaseHistory = async (
  req: Request,
  res: Response<CreateTestRunnerTestCaseHistoryResponse | ErrorResponse>
) => {
  try {
    const body = req.body;
    const files = req.files?.attachments;
    const userId = req.user.id;

    // Check if test runner test case exists
    const testRunnerTestCase = await models.TestRunnerTestCase.findOne({
      where: {
        id: +body.testRunnerTestCaseId,
        deletedAt: null,
      },
    });

    if (!testRunnerTestCase) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_TEST_CASE_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Test Runner Test Case not found"
      );
    }

    const testRunner = await models.TestRunner.findOne({
      where: {
        id: +body.testRunnerId,
        deletedAt: null,
      },
    });

    if (!testRunner) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Test Runner not found"
      );
    }

    const testCase = await models.TestCase.findOne({
      where: {
        id: +body.testCaseId,
        deletedAt: null,
      },
    });

    if (!testCase) {
      return handleError(
        res,
        CONSTANT.API_TEST_EXECUTE.API_TEST_CASES_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Test Case not found"
      );
    }

    const attachmentUrls = await handleHistoryAttachments(files);
    let finalAttachmentUrls = [];

    if (body.existingUrls !== undefined) {
      if (Array.isArray(body.existingUrls)) {
        finalAttachmentUrls = [...body.existingUrls];
      } else if (typeof body.existingUrls === "string") {
        finalAttachmentUrls = [body.existingUrls];
      }
    }

    finalAttachmentUrls.push(...attachmentUrls);

    let newHistoryRecord = {};
    const isExits = await models.TestRunnerTestCaseHistory.findOne({
      where: {
        testRunnerId: +body.testRunnerId,
        testCaseId: +body.testCaseId,
        isSave: false,
        testRunnerTestCaseId: +body.testRunnerTestCaseId,
      },
    });

    if (isExits) {
      await models.TestRunnerTestCaseHistory.update(
        {
          attachments: finalAttachmentUrls,
          comment: body.comment ?? null,
          testCaseStatus: body.testCaseStatus,
        },
        {
          where: {
            id: isExits.id,
          },
        }
      );
    } else {
      newHistoryRecord = await models.TestRunnerTestCaseHistory.create({
        testRunnerTestCaseId: +body.testRunnerTestCaseId,
        testRunnerId: +body.testRunnerId,
        testCaseId: +body.testCaseId,
        comment: body.comment ?? null,
        attachments: attachmentUrls,
        testCaseStatus: body.testCaseStatus,
        createdBy: userId,
        createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
        updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      });
    }

    return handleSuccess(
      res,
      CONSTANT.API_TEST_EXECUTE.API_TEST_RUNNER_TEST_CASE_HISTORY_CREATE_SUCCESS,
      newHistoryRecord,
      {},
      _statuscode.CREATED,
      "Test Runner Test Case History"
    );
  } catch (err: any) {
    console.error("Error creating test runner test case history:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Create Test Runner Test Case History`,
      req.body,
      {},
      _statuscode.ERROR,
      "Create Test Runner Test Case History"
    );
  }
};

export const handleHistoryAttachments = async (
  files: UploadedFile | UploadedFile[] | undefined
): Promise<string[]> => {
  const attachmentNames: string[] = [];

  if (!files) return attachmentNames;

  let fileArray: UploadedFile[] = [];
  if (Array.isArray(files)) {
    fileArray = files;
  } else if (files) {
    fileArray = [files];
  }

  const allowedTypes = CONSTANT.TEST_CASE.ALLOWED_FILE_TYPES;
  const maxSize = 100 * 1024 * 1024;

  for (const file of fileArray) {
    if (!allowedTypes.includes(file.mimetype)) continue;
    if (file.size > maxSize) continue;

    const result = await _upload(file);
    if (result.status === 1) {
      attachmentNames.push(result.name);
    } else {
      console.error("Upload failed:", result.err);
    }
  }

  return attachmentNames;
};
