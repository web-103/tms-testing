import { Request, Response } from "express";
import { _error, handleError, handleSuccess } from "../utils/responseHandler";

import models from "../models/index";
import { PROJECT } from "../utils/constant";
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
} from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";

export const createProject = async (
  req: Request<{}, {}, CreateProjectRequest>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const body: CreateProjectRequest = req.body;

    const existing = await models.Project.findOne({
      where: {
        name: body.name,
        deletedAt: null,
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

    await models.Project.create({
      ...body,
      createdBy: +req.user.id,
      isArchived: true,
    });

    return handleSuccess(
      res,
      PROJECT.PROJECT_CREATION_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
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

    let whereCondition = {};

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

    const projects = await models.Project.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["updatedAt", "deletedAt"],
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
