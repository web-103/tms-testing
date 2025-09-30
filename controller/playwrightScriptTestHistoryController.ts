import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, CONSTANT, PROJECT, USER } from "../utils/constant";
import {
  _statuscode,
  createSearchCondition,
  isAccessibleRoute,
  SortOrder,
} from "../utils/helper";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";
import { Op, Sequelize } from "sequelize";
import { decrypt } from "../config/decrypt";
import axios from "axios";

/**
 * Create Playwright Script Test History
 */
export const createPlaywrightScriptTestHistory = async (body) => {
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

    const created = await models.PlaywrightScriptTestHistory.create({
      playwrightScriptTestIds: body.playwrightScriptTestIds,
      projectId: body.projectId,
      totalTestCase: body.totalTestCase || 0,
      passTestCase: body.passTestCase || 0,
      failedTestCase: body.failedTestCase || 0,
      skippedTestCase: body.skippedTestCase || 0,
      createdBy: body.userId,
      filePath: body.s3FilePath || null,
    });

    const jiraConfig = await models.JiraIntegration.findOne({
      where: { projectId: body.projectId, deletedAt: null },
    });

    if (jiraConfig) {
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

      try {
        await axios.get(
          `${jiraConfig.jiraBaseUrl}/rest/api/3/project/${jiraConfig.jiraProjectId}`,
          authHeader
        );
      } catch (err: any) {
        console.log("Error fetching Jira project:", err.response?.data || err.message);
      }

      const result = {
        createdAt: created.createdAt,
        totalTestCase: body.totalTestCase,
        passTestCase: body.passTestCase,
        failedTestCase: body.failedTestCase,
        skippedTestCase: body.skippedTestCase,
      };

      const jirabody = buildJiraRichBodyForTestScriptResult(
        project.name,
        result,
        body.email
      );

      let linkedTickets: string[] = [];
      const scriptIds = Array.isArray(body.playwrightScriptTestIds)
        ? body.playwrightScriptTestIds.map((x: any) => Number(x))
        : [];

      let scripts: any[] = [];
      if (scriptIds.length > 0) {
        scripts = await models.PlaywrightScript.findAll({
          where: {
            id: { [Op.in]: scriptIds },
            deletedAt: null,
          },
        });

        linkedTickets = Array.from(
          new Set(
            scripts.flatMap((s) =>
              Array.isArray(s.jiraTickets)
                ? s.jiraTickets.filter((t) => t && t.trim() !== "")
                : []
            )
          )
        );
      }

      for (const ticket of linkedTickets) {
        await axios.post(
          `${jiraConfig.jiraBaseUrl}/rest/api/${CONSTANT.JIRA.JIRA_REST_API_VERSION}/issue/${ticket}/comment`,
          { body: jirabody },
          authHeader
        );
      }
    }

    return created;
  } catch (error) {
    console.log("Error creating playwright history", error);
    return true;
  }
};

export const buildJiraRichBodyForTestScriptResult = (
  projectName: string,
  result: any,
  email: string
) => ({
  type: "doc",
  version: 1,
  content: [
    {
      type: "paragraph",
      content: [{ text: `📦 Project: ${projectName}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [
        {
          text: `📅 UI Execution Date: ${new Date(
            result.createdAt
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}`,
          type: "text",
        },
      ],
    },
    {
      type: "paragraph",
      content: [{ text: `👤 Executed By: ${email}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [{ text: `📊 Total: ${result.totalTestCase}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [{ text: `✅ Passed: ${result.passTestCase}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [{ text: `❌ Failed: ${result.failedTestCase}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [
        { text: `🔄 Skipped: ${result.skippedTestCase ?? 0}`, type: "text" },
      ],
    },
  ],
});

/**
 * Get All Histories (with pagination, search, sort)
 */

export const getAllPlaywrightScriptTestHistories = async (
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
        USER.USER_NOT_HAVE_ACCESS_PROJECT,
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Get Dashboard Project Counts"
      );
    }

    let matchedScriptIds: number[] | null = null;

    const { limit, offset } = getPagination(+page, +size);
    if (search) {
      const searchLower = `%${search}%`;

      const matchedScripts = await models.PlaywrightScript.findAll({
        where: {
          ...(projectId ? { projectId } : {}),
          [Op.or]: [
            { title: { [Op.iLike]: searchLower } },
            Sequelize.where(Sequelize.cast(Sequelize.col("id"), "TEXT"), {
              [Op.iLike]: searchLower,
            }),
          ],
        },
        attributes: ["id"],
        raw: true,
      });

      matchedScriptIds = matchedScripts.map((s: any) => Number(s.id));

      whereCondition[Op.or] = [
        {
          playwrightScriptTestIds: {
            [Op.overlap]: matchedScriptIds,
          },
        },
        Sequelize.where(
          Sequelize.cast(
            Sequelize.col("PlaywrightScriptTestHistoryModel.id"),
            "TEXT"
          ),
          { [Op.iLike]: searchLower }
        ),
      ];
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

    const idsToFetch = allScriptIds;

    let scriptsById = new Map<number, any>();
    if (idsToFetch.length) {
      const scripts = await models.PlaywrightScript.findAll({
        where: {
          id: { [Op.in]: idsToFetch },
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

      const relatedScripts = ids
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
        CONSTANT.PLAYWRIGHT.PLAYWRIGHT_HISTORY_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Playwright Script Test History"
      );
    }

    const scriptIds = Array.isArray(history.playwrightScriptTestIds)
      ? history.playwrightScriptTestIds.map((x: any) => Number(x))
      : [];

    let scripts: any[] = [];
    if (scriptIds.length > 0) {
      scripts = await models.PlaywrightScript.findAll({
        where: {
          id: { [Op.in]: scriptIds },
          deletedAt: null,
        },
      });
    }

    return handleSuccess(
      res,
      CONSTANT.PLAYWRIGHT.PLAYWRIGHT_HISTORY_FOUND,
      {
        ...history.toJSON(),
        scripts,
      },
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
      CONSTANT.PLAYWRIGHT.PLAYWRIGHT_UI_EXECUTION_HISTORY_DELETE_SUCCESS,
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
