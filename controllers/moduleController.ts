import { Request, Response } from "express";
import { _success, _error } from "../utils/responseHandler";
import { Module, IModule } from "../models/module";
import { PaginationParams, UpdatePermissionRequest } from "types/role";

export const createModule = async (
  req: Request<{}, {}, IModule>,
  res: Response
) => {
  try {
    const { name, description, projectId } = req.body;

    // const isProjectExist = await Project.findOne({ _id: projectId });

    // if(!isProjectExist){
    //   return _error(res, "Project Not Found", 401);
    // }

    const userId = req.user?.id;
    if (!userId) {
      return _error(res, "Unauthorized access", 401);
    }

    const existingModule = await Module.findOne({ name });

    if (existingModule) {
      return _error(res, "Module with same name already exists.", 400);
    }

    console.log('call here ??????????? 22222');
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

    return _success(res, "Module created successfully", 201, response);
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const listModule = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { offset = 0, limit = 10 } = req.query;
    const [module, total] = await Promise.all([
      Module.find({ deletedAt: null })
        .skip(Number(offset))
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
        Module.countDocuments({ deletedAt: null }),
    ]);
    return _success(res, "Module fetched successfully", 200, {
      rows: module,
      totalCount: total,
    });
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const updateModule = async (
  req: Request<{ id: string }, {}, UpdatePermissionRequest>,
  res: Response
) => {
  // try {
  //   const { id } = req.params;
  //   const { name, key, description, status } = req.body;
  //   const permission = await Permission.findByIdAndUpdate(
  //     id,
  //     { name, key, description, status },
  //     { new: true }
  //   );
  //   if (!permission) {
  //     return _error(res, "Permission not found", 404);
  //   }
  //   const response: PermissionResponse = {
  //     id: permission.id,
  //     name: permission.name,
  //     key: permission.key,
  //     description: permission.description,
  //     status: permission.status as EntityStatus,
  //     createdAt: permission.createdAt,
  //   };
  //   return _success(res, "Permission updated successfully", 200, response);
  // } catch (err: any) {
  //   return _error(res, err.message);
  // }
};

export const deleteModule = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  // try {
  //   const { id } = req.params;
  //   // Check if permission is assigned to any role
  //   const assigned = await RolePermission.exists({
  //     permissionId: id,
  //     deletedAt: null,
  //   });
  //   if (assigned) {
  //     return _error(res, "Cannot delete permission assigned to roles", 400);
  //   }
  //   const permission = await Permission.findByIdAndUpdate(
  //     id,
  //     { deletedAt: new Date() },
  //     { new: true }
  //   );
  //   if (!permission) {
  //     return _error(res, "Permission not found", 404);
  //   }
  //   return _success(res, "Permission deleted successfully", 200, {
  //     id: permission.id,
  //   });
  // } catch (err: any) {
  //   return _error(res, err.message);
  // }
};

export const getModule = async () => {};
