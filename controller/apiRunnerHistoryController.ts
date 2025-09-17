import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, CONSTANT, PROJECT } from "../utils/constant";
import {
  _statuscode,
  createSearchCondition,
  isAccessibleRoute,
  SortOrder,
} from "../utils/helper";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";
import { Op, Sequelize } from "sequelize";

/**
 * Create API Runner History
 */
export const createApiRunnerHistory = async (body) => {
  try {
    const project = await models.Projects.findOne({
      where: {
        id: body.projectId,
        deletedAt: null,
      },
    });

    if (!project) {
      return "Delete Project";
    }

    const created = await models.ApiRunnerHistory.create({
      projectId: body.projectId,
      totalTestCase: body.totalTestCase || 0,
      passTestCase: body.passTestCase || 0,
      failedTestCase: body.failedTestCase || 0,
      skippedTestCase: body.skippedTestCase || 0,
      createdBy: body.userId,
      filePath: body.filePath || null,
    });


    return created;
  } catch (error) {
    console.log("Error creating API runner history", error);
    return true;
  }
};


/**
 * Get All API Runner Histories (with pagination, search, sort)
 */
export const getAllApiRunnerHistories = async (
  req: Request,
  res: Response
) => {
  try {
    let { page, size, projectId } = req.query;

    const rawSearch = (req.query as any).search;
    const search: string | undefined =
      typeof rawSearch === "string" && rawSearch.trim() !== ""
        ? rawSearch.trim()
        : undefined;

    const whereCondition: any = { deletedAt: null };
    if (projectId) {
      whereCondition.projectId = projectId;
    }

    const isAccess = await isAccessibleRoute(req.user, projectId);

    if (!isAccess) {
      return handleError(
        res,
        "User does not have access to this project",
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Get API Runner Histories"
      );
    }

    const { limit, offset } = getPagination(+page, +size);
    
    if (search) {
      const searchLower = `%${search}%`;
      whereCondition[Op.or] = [
        Sequelize.where(
          Sequelize.cast(
            Sequelize.col("ApiRunnerHistoryModel.id"),
            "TEXT"
          ),
          { [Op.iLike]: searchLower }
        ),
        {
          filePath: { [Op.iLike]: searchLower }
        }
      ];
    }

    const histories = await models.ApiRunnerHistory.findAndCountAll({
      where: whereCondition,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: models.Users,
          as: "createdUser",
          attributes: ["id", "firstName", "lastName", "email"],
        },
        {
          model: models.Projects,
          as: "project",
          attributes: ["id", "name"],
        },
      ],
    });

    return handleSuccess(
      res,
      "API_RUNNER_HISTORY_SUCCESS",
      getPaginationData({ count: histories.count, rows: histories.rows }, +page, limit),
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error: any) {
    console.error("❌ Error in getAllApiRunnerHistories:", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Getting API Runner Histories"
    );
  }
};

/**
 * Get Single API Runner History by ID
 */
export const getApiRunnerHistoryById = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    const history = await models.ApiRunnerHistory.findOne({
      where: { id, deletedAt: null },
      include: [
        {
          model: models.Projects,
          as: "project",
          attributes: ["id", "name", "description"],
        },
        {
          model: models.Users,
          as: "createdUser",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
    });

    if (!history) {
      return handleError(
        res,
        "API Runner History not found",
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get API Runner History"
      );
    }

    return handleSuccess(
      res,
      "API_RUNNER_HISTORY_FOUND",
      history.toJSON(),
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("Error fetching API runner history by id", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get API Runner History"
    );
  }
};

/**
 * Delete API Runner History (soft delete)
 */
export const deleteApiRunnerHistory = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    const [deleted] = await models.ApiRunnerHistory.update(
      { deletedAt: new Date() },
      { where: { id, deletedAt: null } }
    );

    if (deleted === 0) {
      return handleError(
        res,
        "API Runner History not found or already deleted",
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete API Runner History"
      );
    }

    return handleSuccess(
      res,
      "API execution history has been deleted successfully.",
      {},
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("Error deleting API runner history", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete API Runner History"
    );
  }
};
