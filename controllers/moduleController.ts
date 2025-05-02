import { Request, Response } from "express";
import { _success, _error, handleSuccess } from "../utils/responseHandler";
import { Module, IModule } from "../models/module";
import { Project } from "../models/projects";
import { PaginationParams } from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";
import { _statuscode } from "../utils/helper";
import { CONSTANT } from "../utils/constant";
import { ErrorResponse } from "../types/auth";

export const createModule = async (
  req: Request<{}, {}, IModule>,
  res: Response
) => {
  try {
    const { name, description, projectId } = req.body;

    const isModuleExist = await Project.findOne({ _id: projectId });

    if (!isModuleExist) {
      return _error(res, CONSTANT.MODULE.MODULE_NOT_FOUND, 404);
    }

    const userId = req.user?.id;

    const existingModule = await Module.findOne({ name, deletedAt: null });

    if (existingModule) {
      return _error(res, CONSTANT.MODULE.MODULE_ALREADY_EXISTS, 400);
    }

    const newModule = await Module.create({
      name,
      description,
      projectId,
      createdBy: userId,
    });

    const response = {
      id: newModule.id,
      name: newModule.name,
      description: newModule.description,
      projectId: newModule.projectId,
      createdBy: newModule.createdBy,
    };

    return _success(
      res,
      CONSTANT.MODULE.MODULE_CREATION_SUCCESS,
      201,
      response
    );
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const listModule = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size } = req.query;
    const { limit, offset } = getPagination(page, size);

    const [modules, total] = await Promise.all([
      Module.find({ deletedAt: null })
        .skip(offset)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Module.countDocuments({ deletedAt: null }),
    ]);

    const data = modules.map((module) => ({
      id: module.id,
      name: module.name,
      description: module.description,
      projectId: module.projectId,
      createdBy: module.createdBy,
    }));

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_FETCH_SUCCESS,
      getPaginationData({ count: total, rows: data }, page, limit),
      {},
      _statuscode.SUCCESS,
      "Module"
    );
  } catch (err) {
    return _error(
      res,
      CONSTANT.MODULE.MOUDLE_FETCH_FAILED,
      _statuscode.SERVER_ERROR,
      {}
    );
  }
};

export const updateModule = async (
  req: Request<{ id: string }, {}, Partial<IModule>>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { name, description, projectId } = req.body;

    const moduleToUpdate = await Module.findOne({
      _id: id,
      createdBy: req.user.id,
      deletedAt: null,
    });

    if (!moduleToUpdate) {
      return _error(res, CONSTANT.MODULE.MODULE_NOT_FOUND, 404);
    }

    if (name && name !== moduleToUpdate.name) {
      const existingModule = await Module.findOne({ name });
      if (existingModule && existingModule.id !== id) {
        return _error(res, CONSTANT.MODULE.MODULE_ALREADY_EXISTS, 400);
      }
    }

    moduleToUpdate.name = name ?? moduleToUpdate.name;
    moduleToUpdate.description = description ?? moduleToUpdate.description;
    moduleToUpdate.projectId = projectId ?? moduleToUpdate.projectId;

    await moduleToUpdate.save();

    const response = {
      id: moduleToUpdate.id,
      name: moduleToUpdate.name,
      description: moduleToUpdate.description,
      projectId: moduleToUpdate.projectId,
      createdBy: moduleToUpdate.createdBy,
    };

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_UPDATE_SUCCESS,
      response,
      {},
      _statuscode.SUCCESS,
      "Module"
    );
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const deleteModule = async (
  req: Request<{ id: string }>,
  res: Response<{ id: string } | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const module = await Module.findOne({ _id: id, deletedAt: null });
    if (!module) {
      return _error(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        _statuscode.NOT_FOUND,
        {}
      );
    }

    module.deletedAt = new Date();
    module.save();

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_DELETE_SUCCESS,
      { id: module.id },
      {},
      _statuscode.SUCCESS,
      "ProjectModule"
    );
  } catch (err) {
    console.error("deleteProject error:", err);
    return _error(
      res,
      CONSTANT.MODULE.MODULE_DELETE_FAILED,
      _statuscode.SERVER_ERROR,
      {}
    );
  }
};

export const getModule = async () => {};
