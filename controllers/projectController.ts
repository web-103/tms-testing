import { Request, Response } from "express";
import { _success, _error, handleSuccess } from "../utils/responseHandler";
import { Project } from "../models/projects";
import { CreateProjectRequest, ProjectResponse } from "../types/projects";
import { ErrorResponse } from "../types/auth";
import { PROJECT } from "../utils/constant";
import { _statuscode } from "../utils/helper";

export const createProject = async (
  req: Request<{}, {}, CreateProjectRequest>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const { name, description, startDate, endDate, tags = [] } = req.body;

    const existing = await Project.findOne({ name: name.trim() });
    if (existing) {
      return _error(
        res,
        PROJECT.PROJECT_ALREADY_EXISTS,
        _statuscode.BAD_REQUEST,
        {}
      );
    }

    const newProj = new Project({
      name: name.trim(),
      description: description?.trim(),
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      tags,
    });

    await newProj.save();

    const projectResponse: ProjectResponse = {
      id: newProj._id.toString(),
      name: newProj.name,
      description: newProj.description || undefined,
      startDate: newProj.startDate,
      endDate: newProj.endDate,
      tags: newProj.tags,
      createdBy: req.user?.id,
    };

    return handleSuccess(
      res,
      PROJECT.PROJECT_CREATION_SUCCESS,
      {
        projectResponse,
      },
      {},
      _statuscode.SUCCESS,
      "ProjectModule"
    );
  } catch (err) {
    console.error("createProject error:", err);
    return _error(
      res,
      PROJECT.PROJECT_CREATION_FAILED,
      _statuscode.SERVER_ERROR,
      {}
    );
  }
};
