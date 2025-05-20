import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode } from "../utils/helper";
import models from "../models/index";
import { Op } from "sequelize";
import { USERTYPES } from "../utils/constant";

export const getDashboardCounts = async (req: Request, res: Response) => {
  try {
    let whereCondition = { deletedAt: null };

    let dashboardData = {};

    if (!req.user.userType) {
      return handleError(
        res,
        "User type configuration missing",
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Get Dashboard Counts"
      );
    }

    // Extract IDs for client_admin roles

    switch (req.user.userType) {
      case "super_admin":
        dashboardData = await getSuperAdminDashboard(whereCondition);
        break;

      case "client_admin":
        dashboardData = await getClientAdminDashboard(req.user.id);
        break;

      // case "qa":
      //   dashboardData = await getQaDashboard(qaRole.id, req.user.id);
      //   break;
    }
    return handleSuccess(
      res,
      "Dashboard fetched successfully",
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

export const getDashboardProjectCounts = async (
  req: Request,
  res: Response
) => {
  const projectId = req.params.id;
  try {
    const [moduleQaCount] = await Promise.all([
      await models.Modules.count({
        where: { deletedAt: null, projectId: projectId },
      }),
    ]);

    const [testCaseCountQa] = await Promise.all([
      models.TestCase.count({
        where: { deletedAt: null, projectId: projectId },
      }),
    ]);

    const [resultsQaTestSuites] = await Promise.all([
      models.TestSuites.count({
        where: {
          moduleId: {
            [Op.in]: models.Sequelize.literal(`
        (SELECT "id" FROM "Modules" WHERE "projectId" IN (
          SELECT "id" FROM "Projects"
          WHERE "deleted_at" IS NULL
        ) AND "deleted_at" IS NULL)
      `),
          },
          deletedAt: null,
        },
      }),
    ]);

    const [result] = await models.sequelize.query(
      `
    SELECT COALESCE(array_length("assign_user", 1), 0) AS "assignedQaUserCount"
    FROM "project"
    WHERE "id" = :project_id AND "deleted_at" IS NULL
    `,
      {
        replacements: { projectId },
        type: models.Sequelize.QueryTypes.SELECT,
      }
    );

    // Extract just the number
    const assignedQaUserCount = Number(result.assignedQaUserCount ?? 0);
    return {
      moduleCount: Number(moduleQaCount || 0),
      testCaseCountQa: Number(testCaseCountQa || 0),
      testSuiteCountQa: Number(resultsQaTestSuites || 0),
      assignedQaUserCount,
    };
  } catch (error) {}
};

async function getSuperAdminDashboard(whereCondition) {
  const qaUsersCount = await models.Users.count({
    where: { ...whereCondition, userType: USERTYPES.QA },
  });

  const projectsCount = await models.Projects.count({ where: whereCondition });

  // New: count actual clients
  const totalClientsCount = await models.Users.count({
    where: {
      ...whereCondition,
      userType: USERTYPES.CLIENT_ADMIN,
    },
  });

  return {
    qaUsersCount,
    projectsCount,
    totalClientsCount,
  };
}

async function getClientAdminDashboard(userId) {
  const [totalProjectCount] = await Promise.all([
    await models.Projects.count({
      where: {
        createdBy: userId,
        deletedAt: null,
      },
    }),
  ]);

  const [qaUserCount] = await Promise.all([
    await models.Users.count({
      where: {
        client_id: userId,
        deletedAt: null,
      },
    }),
  ]);

  return {
    totalProjectCount: Number(totalProjectCount || 0),
    qaUserCount: Number(qaUserCount || 0),
  };
}

async function getQaDashboard(qaRoleId, userId) {
  const [moduleQaCount] = await Promise.all([
    await models.Modules.count({
      where: { deletedAt: null, createdBy: userId },
    }),
  ]);

  const [resultsQaTestSuites] = await Promise.all([
    models.TestSuites.count({ where: { deletedAt: null, createdBy: userId } }),
  ]);

  const [testCaseCountQa] = await Promise.all([
    models.TestCase.count({ where: { deletedAt: null, createdBy: userId } }),
  ]);

  return {
    moduleCount: Number(moduleQaCount || 0),
    testCaseCountQa: Number(testCaseCountQa || 0),
    testSuiteCountQa: Number(resultsQaTestSuites || 0),
  };
}

export const getSuperAdminDashboardCounts = async (
  req: Request,
  res: Response
) => {
  try {
    const [usersCount, projectCounts, subscriptionCounts] = await Promise.all([
      models.Users.count({ where: { deletedAt: null } }),
      models.Projects.count({
        where: {
          deletedAt: null,
        },
      }),
      models.Plan.count({ where: { deletedAt: null } }),
    ]);

    return handleSuccess(
      res,
      "Dashboard fetched successfully",
      {
        usersCount,
        projectCounts,
        subscriptionCounts,
      },
      {},
      _statuscode.SUCCESS,
      "Get Super Admin Dashboard Counts"
    );
  } catch (error) {
    console.error("Error in Dashboard Counts:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Super Admin Dashboard Counts"
    );
  }
};
