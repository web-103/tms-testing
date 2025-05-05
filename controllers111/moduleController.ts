import { Request, Response } from "express";
import {
  _success,
  _error,
  handleSuccess,
  handleError,
} from "../utils/responseHandler";
import { Module, IModule } from "../models111/module";
import { Project } from "../models111/projects";
import { PaginationParams } from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";
import { _statuscode } from "../utils/helper";
import { CONSTANT, PROJECT } from "../utils/constant";
import { ErrorResponse } from "../types/auth";

export const createModule = async (
  req: Request<{}, {}, IModule>,
  res: Response
) => {
  try {
    const { name, description, projectId } = req.body;

    const isModuleExist = await Project.findOne({ _id: projectId , deletedAt: null});

    if (!isModuleExist) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        PROJECT.PROJECT_NOT_FOUND
      );
    }

    const userId = req.user?.id;

    const existingModule = await Module.findOne({
      name,
      deletedAt: null,
    }).populate("projectId");

    if (existingModule) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        CONSTANT.MODULE.MODULE_ALREADY_EXISTS
      );
    }

    const newModule = await (
      await Module.create({
        name,
        description,
        projectId,
        createdBy: userId,
      })
    ).populate("projectId");

    const response = {
      id: newModule.id,
      name: newModule.name,
      description: newModule.description,
      projectId: newModule.projectId,
      createdBy: newModule.createdBy,
    };

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_CREATION_SUCCESS,
      response,
      {},
      _statuscode.SUCCESS,
      "Create New Module"
    );
  } catch (err: any) {
    console.error("Error Creating New Module", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_CREATION_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Create New Module"
    );
  }
};

export const listModule = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size } = req.query;
    const { limit, offset } = getPagination(page, size);

    const [modules, totalModule] = await Promise.all([
      Module.find({ deletedAt: null })
        .populate("projectId")
        .skip(offset)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Module.countDocuments({ deletedAt: null }),
    ]);

    const moduleResponse = modules.map((module) => ({
      id: module.id,
      name: module.name,
      description: module.description,
      projectId: module.projectId,
      createdBy: module.createdBy,
      createdAt: module.createdAt,
      updatedAt: module.updatedAt,
    }));

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_FETCH_SUCCESS,
      getPaginationData(
        { count: totalModule, rows: moduleResponse },
        +page,
        +limit
      ),
      {},
      _statuscode.SUCCESS,
      "Get Module List"
    );
  } catch (err) {
    console.error("Error Listing Module Deatils", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Get Module List"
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
    }).populate("projectId");

    if (!moduleToUpdate) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.MODULE.MODULE_NOT_FOUND
      );
    }

    if (projectId && projectId !== moduleToUpdate.projectId.toString()) {
      const module = await Project.findOne({
        _id: projectId,
        deletedAt: null,
      });

      if (!module) {
        return handleError(
          res,
          PROJECT.PROJECT_NOT_FOUND,
          req.body,
          {},
          _statuscode.NOT_FOUND,
          PROJECT.PROJECT_NOT_FOUND
        );
      }

      moduleToUpdate.projectId = projectId;
    }

    await moduleToUpdate.populate("projectId");

    if (name && name !== moduleToUpdate.name) {
      const existingTestSuits = await Module.findOne({ name });

      if (existingTestSuits && existingTestSuits.id !== id) {
        return handleError(
          res,
          CONSTANT.MODULE.MODULE_ALREADY_EXISTS,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          CONSTANT.MODULE.MODULE_ALREADY_EXISTS
        );
      }

      moduleToUpdate.name = name;
    }

    moduleToUpdate.description = description ?? moduleToUpdate.description;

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
      "Update Module"
    );
  } catch (err: any) {
    console.error("Error Updating Module", err);

    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Update Module"
    );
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
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.MODULE.MODULE_NOT_FOUND
      );
    }

    module.deletedAt = new Date();
    module.save();

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_UPDATE_SUCCESS,
      { id: module.id },
      {},
      _statuscode.SUCCESS,
      "Delete Module"
    );
  } catch (err) {
    console.error("Error Deleting Module", err);
    return handleError(
      res,
      `${CONSTANT.MODULE.MODULE_DELETE_FAILED} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Delete Module"
    );
  }
};

export const getModule = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const module = await Module.findOne({
      _id: id,
      deletedAt: null,
    }).populate("projectId");

    if (!module) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.MODULE.MODULE_NOT_FOUND
      );
    }

    const moduleResponse = {
      id: module.id,
      name: module.name,
      description: module.description,
      projectId: module.projectId,
      createdBy: module.createdBy,
    };

    handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_FETCH_SUCCESS,
      moduleResponse,
      {},
      _statuscode.SUCCESS,
      "Get Module By Id"
    );
  } catch (error) {
    console.error("Error fetching Module By Id:", error);
    return handleError(
      res,
      `${CONSTANT.MODULE.MODULE_DELETE_FAILED} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Get Module By Id"
    );
  }
};
