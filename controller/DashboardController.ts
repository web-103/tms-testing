import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode } from "../utils/helper";
import models from "../models/index";
import DB from "../models/index";

// export const getDashboardCounts = async (req: Request, res: Response) => {
//   try {
//     const [
//       moduleCounts,
//       subscriptionCounts,
//       testSuiteCount,
//       usersCount,
//       projectCounts,
//     ] = await Promise.all([
//       models.Modules.count({ where: { deletedAt: null } }),
//       models.Plan.count({ where: { deletedAt: null } }),
//       models.TestSuites.count({ where: { deletedAt: null } }),
//       models.Users.count({ where: { deletedAt: null } }),
//       models.Projects.count({
//         where: {
//           deletedAt: null,
//         },
//       }),
//     ]);

//     return handleSuccess(
//       res,
//       "Dashboard fetched successfully",
//       {
//         moduleCounts,
//         subscriptionCounts,
//         testSuiteCount,
//         usersCount,
//         projectCounts,
//       },
//       {},
//       _statuscode.SUCCESS,
//       "Get Dashboard Counts"
//     );
//   } catch (error) {
//     console.error("Error in Dashboard Counts:", error);
//     return handleError(
//       res,
//       _getError(error),
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "Get Dashboard Counts"
//     );
//   }
// };

export const getDashboardCounts = async (req: Request, res: Response) => {
  try {
    const isAdmin = await models.Roles.findOne({
      where: {
        id: req.user.roleId,
        deletedAt: null,
      },
    });

    let whereCondition = { deletedAt: null };

    let dashboardData = {};
    const [superAdminRole, clientAdminRole, qaRole] = await Promise.all([
      models.Roles.findOne({ where: { slug: "super_admin", deletedAt: null } }),
      models.Roles.findOne({
        where: { slug: "client_admin", deletedAt: null },
      }),
      models.Roles.findOne({ where: { slug: "qa", deletedAt: null } }),
    ]);

    if (!superAdminRole || !clientAdminRole || !qaRole) {
      return handleError(
        res,
        "Role configuration missing",
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Get Dashboard Counts"
      );
    }

    switch (isAdmin.slug) {
      case "super_admin":
        dashboardData = await getSuperAdminDashboard(
          whereCondition,
          clientAdminRole.id,
          qaRole.id
        );
        break;

      case "client_admin":
        dashboardData = await getClientAdminDashboard(
          whereCondition,
          qaRole.id,
          clientAdminRole.id,
          req.user.id
        );
        break;

      case "qa":
        console.log('req.user.id', req.user.id);
        
        dashboardData = await getQaDashboard(qaRole.id, req.user.id);
        break;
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

async function getSuperAdminDashboard(
  whereCondition,
  clientAdminRoleId,
  qaRoleId
) {
  const clientAdminCount = await models.Users.count({
    where: { ...whereCondition, roleId: clientAdminRoleId },
  });

  const qaUsersCount = await models.Users.count({
    where: { ...whereCondition, roleId: qaRoleId },
  });

  const projectsCount = await models.Projects.count({ where: whereCondition });

  const activePlansCount = await models.Plan.count({
    where: { ...whereCondition, isActive: true },
  });

  return {
    clientAdminCount,
    qaUsersCount,
    projectsCount,
    activePlansCount,
  };
}

async function getClientAdminDashboard(
  whereCondition,
  qaRoleId,
  clientAdminRoleId,
  userId
) {
  const [active, inActive] = await Promise.all([
    models.Users.count({
      where: {
        ...whereCondition,
        roleId: qaRoleId,
        isActive: true,
        clientId: userId,
      },
    }),
    models.Users.count({
      where: { ...whereCondition, roleId: qaRoleId, isActive: false },
    }),
  ]);

  const [resultsQaTestSuites] = await Promise.all([
    models.TestSuites.count({ where: { deletedAt: null, createdBy: userId } }),
  ]);
  

  const [resultProject] = await Promise.all([
    models.Projects.count({ where: { deletedAt: null, createdBy: userId } }),
  ]);
  

  return {
    activeUsers: active,
    inactiveUsers: inActive,
    testCaseCount: Number(resultsQaTestSuites || 0),
    projectCount: Number(resultProject || 0),
  };
}

async function getQaDashboard(qaRoleId, userId) {
 
  const [moduleQaCount] = await Promise.all([
    await models.Modules.count({ where: { deletedAt: null, createdBy: userId } })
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
