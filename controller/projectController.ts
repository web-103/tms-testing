import { Request, Response } from "express";
import { _error, handleError, handleSuccess } from "../utils/responseHandler";

import models from "../models/index";
import { PROJECT } from "../utils/constant";
import { ErrorResponse } from "../types/auth";
import { _getError, _statuscode } from "../utils/helper";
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
    const { page, size, isArchive, tags, search } = req.query;
    const { limit, offset } = getPagination(page, size);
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
