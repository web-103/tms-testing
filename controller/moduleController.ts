import { Request, Response } from "express";
import { Op } from "sequelize";
import models from "../models/index";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT, PROJECT, _statuscode } from "../utils/constant";
import { ModuleRequest } from "interfaces/api/modelInterface";

export const createModule = async (
  req: Request<{}, {}, ModuleRequest>,
  res: Response
) => {
  try {
    const { name, description, projectId } = req.body;
    const userId = req.user?.id!;

    // 1) Check that the project exists and is not soft-deleted
    const project = await models.Projects.findOne({
      where: {
        id: projectId,
        deletedAt: { [Op.is]: null },
      },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        PROJECT.PROJECT_NOT_FOUND
      );
    }

    const existingModule = await models.Module.findOne({
      where: {
        name,
        deletedAt: { [Op.is]: null },
      },
      // include: [{ model: Project, as: "project" }],
    });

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

    // 3) Create the new module
    // const newModule = await ModuleModel.create({
    //   name,
    //   description,
    //   projectId,
    //   createdBy: userId,
    // });

    // 4) Fetch it back with its project association
    // await newModule.reload({
    //   // include: [{ model: ProjectModel, as: "project" }],
    // });

    // 5) Build response payload
    const response = {
      // id: newModule.id,
      // name: newModule.name,
      // description: newModule.description,
      // projectId: newModule.projectId,
      // createdBy: newModule.createdBy,
      // project: newModule.get("project"), // populated project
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
    // return handleError(
    //   res,
    //   `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_CREATION_ERROR}`,
    //   req.body,
    //   {},
    //   _statuscode.INTERNAL_SERVER_ERROR,
    //   "Create New Module"
    // );
  }
};
