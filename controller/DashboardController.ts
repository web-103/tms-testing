import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode } from "../utils/helper";
import models from "../models/index";
import { Op } from "sequelize";
import { CONSTANT, PROJECT, USERTYPES } from "../utils/constant";
import { commonProjectQuery } from "./../services/commonQueryServices";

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
        where: {
          deletedAt: null, projectId: projectId
        },
        include: [
          {
            model: models.Projects,
            as: "project",
            where: {
              id: projectId,
              deletedAt: null,
              ...commonProjectQuery(req.user.id)
            },
            required: true,
            attributes: [],
          },
        ],
      }),
    ]);

    // const testSuiteCount = await models.TestSuites.count({
    //   where: {
    //     deletedAt: null,
    //   },
    //   include: [
    //     {
    //       model: models.Modules,
    //       as: "modules",
    //       attributes: ["id", "name"],
    //       required: true,
    //       include: [
    //         {
    //           model: models.Projects,
    //           as: "project",
    //           where: {
    //             id: projectId,
    //             deletedAt: null,
    //             ...commonProjectQuery(req.user.id)
    //           },
    //           required: true,
    //           attributes: [],
    //         },
    //       ],
    //     },
    //   ],
    // });

    let totalQAUsersCount = 0;

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const project = await models.Projects.findOne({
        where: {
          deletedAt: null,
          id: projectId,
          createdBy: req.user.id,
        },
        attributes: ["assignUser"],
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
          [Op.in]: ["MANUAL", "AI", "IMPORTED"],
        },
      },
      include: [
        {
          model: models.Projects,
          as: "projects",
          where: {
            id: projectId,
            deletedAt: null,
            ...commonProjectQuery(req.user.id)
          },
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
              where: {
                id: projectId,
                deletedAt: null,
                ...commonProjectQuery(req.user.id)
              },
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

const testRunnerResults = await models.TestRunnerResult.findAll({
  where: {
    projectId: projectId,
    deletedAt: null,
  },
  order: [["id", "desc"]], 
});

// Initialize counters
let totalPassTestCase = 0;
let totalFailTestCase = 0;
let totalBlockedTestCase = 0;
let totalSkippedTestCase = 0;
let totalTestCases = 0;

for (const result of testRunnerResults) {
  totalPassTestCase += Number(result.passTestCase || 0);
  totalFailTestCase += Number(result.failedTestCase || 0);
  totalBlockedTestCase += Number(result.blockedTestCase || 0);
  totalSkippedTestCase += Number(result.skippedTestCase || 0);
  totalTestCases += Number(result.totalTestCase || 0);
}

// Calculate not run test cases
const notRunTestcase = totalTestCases - (
  totalPassTestCase +
  totalFailTestCase +
  totalBlockedTestCase +
  totalSkippedTestCase
);

    return handleSuccess(
      res,
      "Dashboard fetched successfully",
      {
        totalModuleCount: Number(moduleQaCount || 0),
        // totalTestSuiteCount: Number(testSuiteCount || 0),
        totalAssignedQacount: Number(totalQAUsersCount || 0),
        testCaseManualCount: Number(testcasemanualcount || 0),
        testCaseAiCount: Number(testcaseaicount || 0),
        totalApiCount: Number(totalApiCount || 0),
        testcaseimportedcount: Number(testcaseimportedcount || 0),
        passTestCase: totalPassTestCase,
        blockedTestCase: totalBlockedTestCase,
        failTestCase: totalFailTestCase,
        skipTestCase: totalSkippedTestCase,
        notRunTestcase: notRunTestcase < 0 ? 0 : notRunTestcase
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

async function getSuperAdminDashboard(whereCondition) {
  const totalQAUsersCount = await models.Users.count({
    where: { ...whereCondition, userType: USERTYPES.QA },
  });

  const totalProjectsCount = await models.Projects.count({
    where: whereCondition,
  });

  // New: count actual clients
  const totalClientAdminsCount = await models.Users.count({
    where: {
      ...whereCondition,
      userType: USERTYPES.CLIENT_ADMIN,
    },
  });

  const totalActivePlanCount = await models.Plan.count({
    where: {
      isActive: true,
      deletedAt: null,
    }
  })
  return {
    totalClientAdminsCount,
    totalQAUsersCount,
    totalProjectsCount,
    totalActivePlanCount,
  };
}

async function getClientAdminDashboard(userId) {
  const [totalProjectsCount] = await Promise.all([
    await models.Projects.count({
      where: {
        createdBy: userId,
        deletedAt: null,
      },
    }),
  ]);

  const [totalQAUsersCount] = await Promise.all([
    await models.Users.count({
      where: {
        client_id: userId,
        deletedAt: null,
      },
    }),
  ]);

  return {
    totalProjectsCount: Number(totalProjectsCount || 0),
    totalQAUsersCount: Number(totalQAUsersCount || 0),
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
