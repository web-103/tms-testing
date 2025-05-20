import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode } from "../utils/helper";
import models from "../models/index";
import { Op } from "sequelize";
import { slugDetails } from "../utils/constant";

export const getDashboardCounts = async (req: Request, res: Response) => {
  try {
    const isAdmin = await models.Roles.findOne({
      where: {
        slug: req.user.userType,
      },
      attributes: ["id", "slug"],
    });

    let whereCondition = { deletedAt: null };

    let dashboardData = {};

    const [superAdminRole, clientAdminRoles, qaRoles] = await Promise.all([
      models.Roles.findOne({ where: { slug: slugDetails.SUPER_ADMIN, deletedAt: null } }),
      models.Roles.findAll({
        where: { slug: slugDetails.CLIENT_ADMIN, deletedAt: null },
        attributes: ["id"],
      }),
      models.Roles.findAll({
        where: { slug: slugDetails.QA, deletedAt: null },
        attributes: ["id"],
      }),
    ]);

    if (!superAdminRole || !clientAdminRoles || !qaRoles) {
      return handleError(
        res,
        "Role configuration missing",
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Get Dashboard Counts"
      );
    }

    // Extract IDs for client_admin roles
    const clientAdminRoleIds = clientAdminRoles.map((r) => r.id);
    const qaRoleIds = qaRoles.map((r) => r.id);

    switch (isAdmin.slug) {
      case "super_admin":
        dashboardData = await getSuperAdminDashboard(
          whereCondition,
          clientAdminRoleIds,
          qaRoleIds
        );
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

async function getSuperAdminDashboard(
  whereCondition,
  clientAdminRoleIds,
  qaRoleIds
) {
  const qaUsersCount = await models.Users.count({
    where: { ...whereCondition, roleId: { [Op.in]: qaRoleIds } },
  });

  const projectsCount = await models.Projects.count({ where: whereCondition });

  // New: count actual clients
  const totalClientsCount = await models.Users.count({
    where: {
      ...whereCondition,
      roleId: { [Op.in]: clientAdminRoleIds },
      user_type: "client_admin",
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

  // const [result] = await models.sequelize.query(
  //   `
  // SELECT COALESCE(SUM(array_length("assign_user", 1)), 0) AS "assignedQaUserCount"
  // FROM "project"
  // WHERE "created_by" = :userId AND "deleted_at" IS NULL
  // `,
  //   {
  //     replacements: { userId },
  //     type: models.Sequelize.QueryTypes.SELECT,
  //   }
  // );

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
