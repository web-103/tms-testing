import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT } from "../utils/constant";
import { _getError, _statuscode } from "../utils/helper";

import models from "../models/index";

export const getDashboardCounts = async (req: Request, res: Response) => {
  try {
    const [
      moduleCounts,
      subscriptionCounts,
      testSuiteCount,
      usersCount,
      projectCounts,
    ] = await Promise.all([
      models.Modules.count({ where: { deletedAt: null } }),
      models.Plan.count({ where: { deletedAt: null } }),
      models.TestSuites.count({ where: { deletedAt: null } }),
      models.Users.count({ where: { deletedAt: null } }),
      models.Projects.count({
        where: {
          deletedAt: null,
        },
      }),
    ]);

    return handleSuccess(
      res,
      "Dashboard fetched successfully",
      {
        moduleCounts,
        subscriptionCounts,
        testSuiteCount,
        usersCount,
        projectCounts,
      },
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
