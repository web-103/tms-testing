import { Request, Response } from "express";
import { _error, handleError, handleSuccess } from "../utils/responseHandler";

import models from "../models/index";
import { PROJECT, slugDetails } from "../utils/constant";
import { ErrorResponse } from "../types/auth";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";
import {
  CreateProjectRequest,
  PaginationParams,
  ProjectResponse,
  UpdateProjectRequest,
} from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";
import { Op, Sequelize } from "sequelize";

export const createProject = async (
  req: Request<{}, {}, CreateProjectRequest>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const body: CreateProjectRequest = req.body;

    const existing = await models.Projects.findOne({
      where: {
        name: body.name,
        deletedAt: null,
        createdBy: req.user.id,
      },
    });

    if (existing) {
      return handleError(
        res,
        PROJECT.PROJECT_ALREADY_EXISTS,
        body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Project"
      );
    }

    await models.Projects.create({
      ...body,
      createdBy: +req.user.id,
      isArchived: true,
    });

    return handleSuccess(
      res,
      PROJECT.PROJECT_CREATION_SUCCESS,
      {},
      {},
      _statuscode.CREATED,
      "Create Project"
    );
  } catch (error) {
    console.log("Error in create project", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Project"
    );
  }
};

export const listProjects = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size, search, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: {
      deletedAt: null;
      createdBy?: string;
      assignUser?: string | { [key: symbol]: any };
    } = { deletedAt: null };

    const role = await models.Roles.findOne({
      where: {
        id: req.user.roleId,
      },
      attributes: ["id", "slug"],
    });

    if (!req.user.isAdmin) {
      if (role.slug === slugDetails.CLIENT_ADMIN) {
        whereCondition.createdBy = req.user.id;
      }
      if (role.slug === slugDetails.QA) {
        whereCondition.assignUser = {
          [Op.contains]: [req.user.id],
        };
      }
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "name",
        "description",
        "tags",
      ]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }

    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder | null =
      typeof sortorder === "string" &&
      (sortorder === SortOrder.ASC || sortorder === SortOrder.DESC)
        ? (sortorder as SortOrder)
        : null;

    let orderby: any = [["createdAt", SortOrder.DESC]];

    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    const projects = await models.Projects.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["assignUser","updatedAt", "deletedAt"],
        include: [
          [
            Sequelize.literal(`(
                      SELECT COUNT(*)
                      FROM "modules" AS md
                      WHERE md."project_id" = "ProjectModel"."id"
                      AND md."deleted_at" IS NULL
                    )`),
            "modulesCount",
          ],
        ],
      },
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      "Project Fetched successfully",
      getPaginationData({ ...projects }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "Project listing"
    );
  } catch (error) {
    console.error("list project error:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List All Projects"
    );
  }
};

export const viewProject = async (
  req: Request<{ id: string }>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const project = await models.Projects.findOne({
      where: {
        deletedAt: null,
        id,
      },
    });

    handleSuccess(
      res,
      PROJECT.PROJECT_FETCH_BY_ID_SUCCESS,
      project,
      {},
      _statuscode.SUCCESS,
      "Get Project by ID"
    );
  } catch (error) {
    console.log("Error in getting project by id", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Project by ID"
    );
  }
};

export const deleteProject = async (
  req: Request<{ id: string }>,
  res: Response<{ id: string } | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const project = await models.Projects.findOne({
      where: {
        id,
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

    await models.Projects.update(
      {
        deletedAt: new Date(),
      },
      {
        where: {
          id,
        },
      }
    );

    handleSuccess(
      res,
      PROJECT.PROJECT_DELETE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Delete Project"
    );
  } catch (error) {
    console.log("Error in delete project", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete Project"
    );
  }
};

export const updateProject = async (
  req: Request<
    { id: string },
    {},
    UpdateProjectRequest & { removeUser?: number[] }
  >,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const { removeUser = [], assignUser: rawAssign = [], ...body } = req.body;

    const removeUserIds: number[] = Array.isArray(removeUser)
      ? removeUser.map(Number)
      : [];

    const assignUserIds: number[] = Array.isArray(rawAssign)
      ? rawAssign.map((u) => Number(u))
      : [];

    const project = await models.Projects.findOne({
      where: {
        id,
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
        "Update Project"
      );
    }

    let updatedAssignUser: number[] = Array.isArray(project.assignUser)
      ? project.assignUser
      : [];

    if (Array.isArray(removeUserIds) && removeUserIds.length > 0) {
      updatedAssignUser = project.assignUser.filter(
        (userId: number) => !removeUserIds.includes(userId)
      );
    }

    if (assignUserIds.length > 0) {
      assignUserIds.forEach((userId) => {
        if (!updatedAssignUser.includes(userId)) {
          updatedAssignUser.push(userId);
        }
      });
    }

    await models.Projects.update(
      {
        ...body,
        assignUser: updatedAssignUser,
      },
      {
        where: {
          id,
        },
      }
    );

    handleSuccess(
      res,
      PROJECT.PROJECT_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update Project"
    );
  } catch (error) {
    console.log("Error in update project", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Project"
    );
  }
};
