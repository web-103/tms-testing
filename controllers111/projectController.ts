import { Request, Response } from "express";
import { _error, handleError, handleSuccess } from "../utils/responseHandler";
import { Project } from "../models111/projects";
import {
  CreateProjectRequest,
  UpdateProjectRequest,
  ProjectResponse,
  PaginationParams,
} from "../types/projects";
import { ErrorResponse } from "../types/auth";
import { PROJECT } from "../utils/constant";
import { _getError, _statuscode } from "../utils/helper";
import { getPagination, getPaginationData } from "../utils/pagination";

export const createProject = async (
  req: Request<{}, {}, CreateProjectRequest>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const {
      name,
      description,
      startDate,
      endDate,
      tags = [],
      isArchive,
    } = req.body;

    const existing = await Project.findOne({
      name: name.trim(),
      deletedAt: null,
    });
    if (existing) {
      return handleError(
        res,
        PROJECT.PROJECT_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Project"
      );
    }

    const newProj = new Project({
      name: name.trim(),
      description: description?.trim(),
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      tags,
      createdBy: req.user?.id,
      isArchive,
    });

    await newProj.save();

    const projectResponse: ProjectResponse = {
      id: newProj._id.toString(),
      name: newProj.name,
      description: newProj.description || undefined,
      startDate: newProj.startDate,
      endDate: newProj.endDate,
      tags: newProj.tags,
      createdBy: newProj.createdBy,
      isArchive: newProj.isArchive,
    };

    return handleSuccess(
      res,
      PROJECT.PROJECT_CREATION_SUCCESS,
      projectResponse,
      {},
      _statuscode.SUCCESS,
      "Create Project"
    );
  } catch (err) {
    console.error("createProject error:", err);
    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Project"
    );
  }
};

// Get paginated list of projects
export const getProjects = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size, isArchive, tags } = req.query;
    const { limit, offset } = getPagination(page, size);

    const filter: any = { deletedAt: null };

    if (typeof isArchive !== "undefined") {
      filter.isArchive = isArchive;
    }

    if (tags) {
      const tagArray = Array.isArray(tags) ? tags : [tags];
      filter.tags = { $all: tagArray };
    }

    const [projects, total] = await Promise.all([
      Project.find(filter).skip(offset).limit(limit).sort({ createdAt: -1 }),
      Project.countDocuments(filter),
    ]);

    const data = projects.map((proj) => ({
      id: proj.id,
      name: proj.name,
      description: proj.description || undefined,
      startDate: proj.startDate,
      endDate: proj.endDate,
      tags: proj.tags,
      isArchive: proj.isArchive,
      createdBy: proj.createdBy,
    }));

    return handleSuccess(
      res,
      PROJECT.PROJECT_FETCH_SUCCESS,
      getPaginationData({ count: total, rows: data }, page, limit),
      {},
      _statuscode.SUCCESS,
      "Get Project List"
    );
  } catch (err) {
    console.error("getProjects error:", err);
    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Project List"
    );
  }
};

// Get a single project by ID
export const getProjectById = async (
  req: Request<{ id: string }>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const proj = await Project.findOne({ _id: id, deletedAt: null });
    if (!proj) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Get Project by Id"
      );
    }

    const projectResponse: ProjectResponse = {
      id: proj.id,
      name: proj.name,
      description: proj.description || undefined,
      startDate: proj.startDate,
      endDate: proj.endDate,
      tags: proj.tags,
      isArchive: proj.isArchive,
      createdBy: proj.createdBy,
    };

    return handleSuccess(
      res,
      PROJECT.PROJECT_FETCH_BY_ID_SUCCESS,
      projectResponse,
      {},
      _statuscode.SUCCESS,
      "Get Project by Id"
    );
  } catch (err) {
    console.error("getProjectById error:", err);
    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Project by Id"
    );
  }
};

// Update a project
export const updateProject = async (
  req: Request<{ id: string }, {}, UpdateProjectRequest>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const { description, startDate, endDate, tags, isArchive } = req.body;

    const proj = await Project.findOne({ _id: id, deletedAt: null });
    if (!proj) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Update Project"
      );
    }

    // Check for duplicate name
    // if (name && name.trim() !== proj.name) {
    //   const existing = await Project.findOne({
    //     name: name.trim(),
    //     deletedAt: null,
    //   });
    //   if (existing) {
    //     return handleError(
    //       res,
    //       PROJECT.PROJECT_ALREADY_EXISTS,
    //       req.body,
    //       {},
    //       _statuscode.BAD_REQUEST,
    //       "Update Project"
    //     );
    //   }
    // }

    // proj.name = name?.trim() || proj.name;
    proj.description = description?.trim() ?? proj.description;
    proj.startDate = startDate ? new Date(startDate) : proj.startDate;
    proj.endDate = endDate ? new Date(endDate) : proj.endDate;
    proj.tags = tags ?? proj.tags;
    proj.isArchive = isArchive ?? proj.isArchive;

    await proj.save();

    const projectResponse: ProjectResponse = {
      id: proj.id,
      name: proj.name,
      description: proj.description || undefined,
      startDate: proj.startDate,
      endDate: proj.endDate,
      tags: proj.tags,
      isArchive: proj.isArchive,
      createdBy: proj.createdBy,
    };

    return handleSuccess(
      res,
      PROJECT.PROJECT_UPDATE_SUCCESS,
      projectResponse,
      {},
      _statuscode.SUCCESS,
      "Update Project"
    );
  } catch (err) {
    console.error("updateProject error:", err);
    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Project"
    );
  }
};

// Soft-delete a project
export const deleteProject = async (
  req: Request<{ id: string }>,
  res: Response<{ id: string } | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const proj = await Project.findOne({ _id: id, deletedAt: null });
    if (!proj) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Delete Project"
      );
    }

    proj.deletedAt = new Date();
    await proj.save();

    return handleSuccess(
      res,
      PROJECT.PROJECT_DELETE_SUCCESS,
      { id: proj.id },
      {},
      _statuscode.SUCCESS,
      "Delete Project"
    );
  } catch (err) {
    console.error("deleteProject error:", err);
    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete Project"
    );
  }
};
