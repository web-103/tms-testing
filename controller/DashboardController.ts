import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode, isAccessibleRoute } from "../utils/helper";
import models from "../models/index";
import { Op, WhereOptions } from "sequelize";
import { CONSTANT, PROJECT, USER, USERTYPES } from "../utils/constant";
import { commonProjectQuery } from "./../services/commonQueryServices";
import {
  GetDashboardCountsResponse,
  GetDashboardProjectCountsResponse,
} from "interfaces/dashboard";
import { ErrorResponse } from "types/auth";

export const getDashboardCounts = async (
  req: Request,
  res: Response<GetDashboardCountsResponse | ErrorResponse>
) => {
  try {
    if (!req.user.userType) {
      return handleError(
        res,
        CONSTANT.USER.USER_TYPE_CONFIGURE_MISSING,
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Get Dashboard Counts"
      );
    }

    let dashboardData = {};

    const organizationId = req.user.organizationId;
    let whereCondition: any = {};
    const isClientAdmin = req.user.userType === USERTYPES.CLIENT_ADMIN;
    const isAdmin = req.user.userType === USERTYPES.ADMIN;

    if (isClientAdmin || isAdmin) {
      const user = await models.Users.findByPk(+req.user.id);
      const clientId = isClientAdmin ? req.user.id : user.clientId;

      const adminUsers = await models.Users.findAll({
        where: {
          clientId: clientId,
          deletedAt: null,
          userType: USERTYPES.ADMIN,
        },
        attributes: ["id"],
      });

      const adminUserIds = adminUsers.map((user) => user.id);

      whereCondition.createdBy = {
        [Op.in]: [clientId, ...adminUserIds],
      };
    }

    switch (req.user.userType) {
      case "super_admin":
        dashboardData = await getSuperAdminDashboard(
          { deletedAt: null },
          organizationId
        );
        break;

      case "client_admin":
        dashboardData = await getClientAdminDashboard(
          req.user.id,
          whereCondition
        );
        break;

      case "admin":
        const loggedInuser = await models.Users.findByPk(+req.user.id, {
          attributes: ["id", "clientId"],
        });
        dashboardData = await getClientAdminDashboard(
          loggedInuser.clientId,
          whereCondition
        );
        break;
    }

    return handleSuccess(
      res,
      CONSTANT.DASHBOARD.DASHBOARD_FETCH_SUCCESS,
      dashboardData,
      {},
      _statuscode.SUCCESS,
      "Get Dashboard Counts"
    );
  } catch (error) {
    console.error("Error in Dashboard Counts:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Dashboard Counts"
    );
  }
};

async function getSuperAdminDashboard(whereCondition, organizationId: string) {
  const [
    totalQAUsersCount,
    totalProjectsCount,
    totalClientAdminsCount,
    totalActivePlanCount,
  ] = await Promise.all([
    models.Users.count({
      where: { ...whereCondition, userType: USERTYPES.QA },
    }),
    models.Projects.count({ where: whereCondition }),
    models.Users.count({
      where: { ...whereCondition, userType: USERTYPES.CLIENT_ADMIN },
    }),
    models.Plan.count({
      where: {
        isActive: true,
        deletedAt: null,
        slug: { [Op.ne]: null },
      },
    }),
  ]);

  return {
    totalClientAdminsCount,
    totalQAUsersCount,
    totalProjectsCount,
    totalActivePlanCount,
  };
}

async function getClientAdminDashboard(userId, whereCondition) {
  const [totalProjectsCount, totalQAUsersCount] = await Promise.all([
    models.Projects.count({ where: { ...whereCondition, deletedAt: null } }),
    models.Users.count({ where: { client_id: userId, deletedAt: null } }),
  ]);

  return {
    totalProjectsCount: Number(totalProjectsCount || 0),
    totalQAUsersCount: Number(totalQAUsersCount || 0),
  };
}

export const getDashboardProjectCounts = async (
  req: Request<{ id: string }, {}, {}>,
  res: Response<GetDashboardProjectCountsResponse | ErrorResponse>
) => {
  const projectId = req.params.id;
  const baseProjectCondition: WhereOptions = {
    id: projectId,
    deletedAt: null,
  };

  const isAccess = await isAccessibleRoute(req.user, projectId);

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

  let userId;

  if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
    userId = req.user.id;
  } else if (req.user.userType === USERTYPES.ADMIN) {
    const loggedInuser = await models.Users.findByPk(+req.user.id, {
      attributes: ["id", "clientId"],
    });

    if (req.user.userType === USERTYPES.ADMIN) {
      userId = loggedInuser.clientId;
    }
  } else {
    userId = req.user.id;
  }

  const projectWhereCondition = { ...baseProjectCondition };
  const isSuperAdmin = req.user.userType === USERTYPES.SUPER_ADMIN;

  if (!isSuperAdmin) {
    Object.assign(projectWhereCondition);
  }

  try {
    const [moduleQaCount] = await Promise.all([
      await models.Modules.count({
        where: {
          deletedAt: null,
          projectId: projectId,
        },
        include: [
          {
            model: models.Projects,
            as: "project",
            where: projectWhereCondition,
            required: true,
            attributes: [],
          },
        ],
      }),
    ]);

    let totalQAUsersCount = 0;

    if (
      req.user.userType === USERTYPES.CLIENT_ADMIN ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const project = await models.Projects.findOne({
        where: {
          deletedAt: null,
          id: projectId,
          createdBy: userId,
        },
        attributes: ["assignUser"],
      });

      if (project && Array.isArray(project.assignUser)) {
        totalQAUsersCount = project.assignUser.length;
      }
    }

    if (req.user.userType === USERTYPES.SUPER_ADMIN) {
      const project = await models.Projects.findOne({
        where: {
          deletedAt: null,
          id: projectId,
        },
      });

      if (project && Array.isArray(project.assignUser)) {
        totalQAUsersCount = project.assignUser.length;
      }
    }

    if (req.user.userType === USERTYPES.QA) {
      const projectCount = await models.Projects.findAll({
        where: {
          deletedAt: null,
          id: projectId,
        },
      });

      let assignUserCount = 0;

      if (projectCount.length > 0) {
        assignUserCount = projectCount[0].assignUser?.length || 0;
      } else {
        return handleError(
          res,
          PROJECT.PROJECT_NOT_FOUND,
          "",
          {},
          _statuscode.BAD_REQUEST,
          "Get Dashboard counts"
        );
      }

      totalQAUsersCount = assignUserCount;
    }

    const testCases = await models.TestCase.findAll({
      where: {
        deletedAt: null,
        projectId: projectId,

        testCaseType: {
          [Op.in]: ["MANUAL", "AI", "IMPORTED", "AUTOMATED"],
        },
      },
      include: [
        {
          model: models.Projects,
          as: "projects",
          where: projectWhereCondition,
          required: true,
          attributes: [],
        },
      ],
    });

    const totalApiCount = await models.ApiRequest.count({
      where: {
        deletedAt: null,
        isSave: true,
      },
      include: [
        {
          model: models.Collections,
          where: {
            deletedAt: null,
            projectId: projectId,
          },
          include: [
            {
              model: models.Projects,
              where: projectWhereCondition,
              required: true,
              attributes: [],
            },
          ],
          required: true,
        },
      ],
    });

    const testcasemanualcount = testCases.filter(
      (tc) => tc.testCaseType === CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.MANUAL
    ).length;
    const testcaseaicount = testCases.filter(
      (tc) => tc.testCaseType === CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI
    ).length;
    const testcaseimportedcount = testCases.filter(
      (tc) =>
        tc.testCaseType === CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.IMPORTED
    ).length;
    const linkedTestCase = testCases.filter(
      (tc) =>
        tc.testCaseType === CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AUTOMATED
    ).length;

    const testRunnerResults = await models.TestRunnerResult.findAll({
      where: {
        projectId: projectId,
        deletedAt: null,
      },
      order: [["id", "desc"]],
      limit: 5,
    });

    let notRunTestcase = 0;
    let latestRun = testRunnerResults[0];

    if (latestRun) {
      notRunTestcase =
        latestRun.totalTestCase -
        ((latestRun.passTestCase ?? 0) +
          (latestRun.failedTestCase ?? 0) +
          (latestRun.blockedTestCase ?? 0) +
          (latestRun.skippedTestCase ?? 0));
    }

    const playwrightHistories =
      await models.PlaywrightScriptTestHistory.findAll({
        where: { deletedAt: null, projectId: +projectId },
        order: [["createdAt", "DESC"]],
        limit: 5,
      });

    const automatedTestCase = await models.PlaywrightScript.count({
      where: { deletedAt: null, projectId: +projectId },
    });

    return handleSuccess(
      res,
      CONSTANT.DASHBOARD.DASHBOARD_FETCH_SUCCESS,
      {
        totalModuleCount: Number(moduleQaCount ?? 0),
        totalAssignedQacount: Number(totalQAUsersCount || 0),
        testCaseManualCount: Number(testcasemanualcount ?? 0),
        testCaseAiCount: Number(testcaseaicount ?? 0),
        totalApiCount: Number(totalApiCount ?? 0),
        testcaseimportedcount: Number(testcaseimportedcount ?? 0),
        linkedTestCase: Number(linkedTestCase ?? 0),
        automatedTestCase: Number(automatedTestCase ?? 0),

        // Most recent test run stats (latest run)
        passTestCase: Number(latestRun?.passTestCase ?? 0),
        blockedTestCase: Number(latestRun?.blockedTestCase ?? 0),
        failTestCase: Number(latestRun?.failedTestCase ?? 0),
        skipTestCase: Number(latestRun?.skippedTestCase ?? 0),
        notRunTestcase: notRunTestcase < 0 ? 0 : notRunTestcase,

        // Send latest 5 test runs with notRunTestcase
        recentTestRuns: testRunnerResults.map((run) => {
          const notRun =
            (run.totalTestCase ?? 0) -
            ((run.passTestCase ?? 0) +
              (run.failedTestCase ?? 0) +
              (run.blockedTestCase ?? 0) +
              (run.skippedTestCase ?? 0));

          return {
            id: run.uniqueIdentifier,
            createdAt: run.createdAt,
            totalTestCase: run.totalTestCase,
            passTestCase: run.passTestCase,
            failedTestCase: run.failedTestCase,
            blockedTestCase: run.blockedTestCase,
            skippedTestCase: run.skippedTestCase,
            notRunTestcase: notRun < 0 ? 0 : notRun,
          };
        }),

        recentUITestRuns: playwrightHistories,
      },
      {},
      _statuscode.SUCCESS,
      "Get Dashboard Counts"
    );
  } catch (error) {
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Dashboard Counts By project id"
    );
  }
};
