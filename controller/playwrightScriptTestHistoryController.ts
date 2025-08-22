import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, PROJECT } from "../utils/constant";
import { _statuscode, createSearchCondition, SortOrder } from "../utils/helper";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";
import { Op } from "sequelize";
import { log } from "console";
import { logging } from "googleapis/build/src/apis/logging";

/**
 * Create Playwright Script Test History
 */
export const createPlaywrightScriptTestHistory = async (
  req: Request,
  res: Response
) => {
  try {
    const body = req.body;
    const project = await models.Projects.findOne({
      where: {
        id: body.projectId,
        deletedAt: null,
      },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.SUCCESS,
        "Delete Project"
      );
    }

    const created = await models.PlaywrightScriptTestHistory.create({
      playwrightScriptTestIds: body.playwrightScriptTestIds,
      projectId: body.projectId,
      totalTestCase: body.totalTestCase || 0,
      passTestCase: body.passTestCase || 0,
      failedTestCase: body.failedTestCase || 0,
      skippedTestCase: body.skippedTestCase || 0,
      createdBy: +req.user.id,
    });

    return handleSuccess(
      res,
      "PLAYWRIGHT_HISTORY_CREATED",
      created,
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("Error creating playwright history", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Playwright Script Test History"
    );
  }
};

/**
 * Get All Histories (with pagination, search, sort)
 */
export const getAllPlaywrightScriptTestHistories = async (
  req: Request,
  res: Response
) => {
  try {
    const { page, size } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    const histories = await models.PlaywrightScriptTestHistory.findAndCountAll({
      where: { deletedAt: null },
      limit,
      offset,
      order: [["createdAt", "DESC"]],
    });

    let allScriptIds: number[] = [];
    histories.rows.forEach((history: any) => {
      if (Array.isArray(history.playwrightScriptTestIds)) {
        allScriptIds = [...allScriptIds, ...history.playwrightScriptTestIds];
      }
    });

    allScriptIds = [...new Set(allScriptIds)];
    console.log("allScriptIds", allScriptIds);

    const scripts: any[] = [];
    for (const scriptId of allScriptIds) {
      const script = await models.PlaywrightScript.findOne({
        where: {
          id: scriptId,
          deletedAt: null,
        },
        include: [
          {
            model: models.PlaywrightScriptTest,
            as: "test_data",
          },
          // {
          //   model: models.Users,
          //   as: "created_user",
          //   attributes: ["id", "firstName", "lastName", "email"],
          // },
        ],
      });

      console.log("script", script);
      if (script) {
        scripts.push(script);
      }
    }

    const historyWithScripts = histories.rows.map((history: any) => {
      const relatedScripts = scripts.filter((s: any) =>
        history.playwrightScriptTestIds.includes(s.id)
      );
      return {
        ...history.toJSON(),
        scripts: relatedScripts,
      };
    });

    return handleSuccess(
      res,
      "PLAYWRIGHT_SCRIPT_TEST_HISTORY_SUCCESS",
      getPaginationData(
        { count: histories.count, rows: historyWithScripts },
        +page,
        limit
      ),
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error: any) {
    console.error("❌ Error in getAllPlaywrightScriptTestHistories:", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Getting Playwright Script Test Histories"
    );
  }
};

/**
 * Get Single History by ID
 */
export const getPlaywrightScriptTestHistoryById = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    const history = await models.PlaywrightScriptTestHistory.findOne({
      where: { id, deletedAt: null },
      include: [
        {
          model: models.Projects,
          as: "project_details",
        },
      ],
    });

    if (!history) {
      return handleError(
        res,
        "History not found",
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Playwright Script Test History"
      );
    }

    return handleSuccess(
      res,
      "PLAYWRIGHT_HISTORY_FOUND",
      history,
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("Error fetching playwright history by id", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Playwright Script Test History"
    );
  }
};

/**
 * Update History
 */
export const updatePlaywrightScriptTestHistory = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;
    const body = req.body;

    const [updated] = await models.PlaywrightScriptTestHistory.update(body, {
      where: { id, deletedAt: null },
    });

    if (updated === 0) {
      return handleError(
        res,
        "History not found or not updated",
        {},
        {},
        _statuscode.NOT_FOUND,
        "Update Playwright Script Test History"
      );
    }

    const history = await models.PlaywrightScriptTestHistory.findByPk(id);

    return handleSuccess(
      res,
      "PLAYWRIGHT_HISTORY_UPDATED",
      history,
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("Error updating playwright history", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Playwright Script Test History"
    );
  }
};

/**
 * Delete History (soft delete)
 */
export const deletePlaywrightScriptTestHistory = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    const [deleted] = await models.PlaywrightScriptTestHistory.update(
      { deletedAt: new Date() },
      { where: { id, deletedAt: null } }
    );

    if (deleted === 0) {
      return handleError(
        res,
        "History not found or already deleted",
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Playwright Script Test History"
      );
    }

    return handleSuccess(
      res,
      "PLAYWRIGHT_HISTORY_DELETED",
      {},
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("Error deleting playwright history", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete Playwright Script Test History"
    );
  }
};
