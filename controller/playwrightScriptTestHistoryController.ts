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
    const { page, size, projectId } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    const rawSearch = (req.query as any).search;
    const search: string | undefined =
      typeof rawSearch === "string" && rawSearch.trim() !== ""
        ? rawSearch.trim()
        : undefined;

    const whereCondition: any = { deletedAt: null };
    if (projectId) {
      whereCondition.projectId = projectId;
    }

    let matchedScriptIds: number[] | null = null;
    if (search) {
      const matchedScripts = await models.PlaywrightScript.findAll({
        where: {
          deletedAt: null,
          ...(projectId ? { projectId } : {}),
          title: { [Op.iLike]: `%${search}%` },
        },
        attributes: ["id"],
        raw: true,
      });

      matchedScriptIds = matchedScripts.map((s: any) => Number(s.id));

      if (matchedScriptIds.length === 0) {
        return handleSuccess(
          res,
          "PLAYWRIGHT_SCRIPT_TEST_HISTORY_SUCCESS",
          getPaginationData({ count: 0, rows: [] }, +page, limit),
          {},
          _statuscode.SUCCESS,
          ""
        );
      }

      whereCondition.playwrightScriptTestIds = {
        [Op.overlap]: matchedScriptIds,
      };
    }

    const histories = await models.PlaywrightScriptTestHistory.findAndCountAll({
      where: whereCondition,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: models.Users,
          as: "created_user",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
    });

    let allScriptIds: number[] = [];
    for (const h of histories.rows as any[]) {
      const ids = Array.isArray(h.playwrightScriptTestIds)
        ? h.playwrightScriptTestIds.map((x: any) => Number(x))
        : [];
      allScriptIds.push(...ids);
    }
    allScriptIds = Array.from(new Set(allScriptIds));

    const idsToFetch =
      search && matchedScriptIds
        ? allScriptIds.filter((id) => matchedScriptIds!.includes(id))
        : allScriptIds;

    let scriptsById = new Map<number, any>();
    if (idsToFetch.length) {
      const scripts = await models.PlaywrightScript.findAll({
        where: {
          id: { [Op.in]: idsToFetch },
          deletedAt: null,
        },
        attributes: ["id", "title", "filePath"],
      });

      scriptsById = new Map(
        scripts.map((s: any) => [Number(s.id), s.toJSON ? s.toJSON() : s])
      );
    }

    const rows = (histories.rows as any[]).map((history) => {
      const ids = Array.isArray(history.playwrightScriptTestIds)
        ? history.playwrightScriptTestIds.map((x: any) => Number(x))
        : [];

      const relevantIds =
        search && matchedScriptIds
          ? ids.filter((id) => matchedScriptIds!.includes(id))
          : ids;

      const relatedScripts = relevantIds
        .map((id) => scriptsById.get(id))
        .filter(Boolean);

      return {
        ...history.toJSON(),
        scripts: relatedScripts,
      };
    });

    return handleSuccess(
      res,
      "PLAYWRIGHT_SCRIPT_TEST_HISTORY_SUCCESS",
      getPaginationData({ count: histories.count, rows }, +page, limit),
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
