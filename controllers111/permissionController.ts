import { Request, Response } from "express";
import { _success, _error } from "../utils/responseHandler";
import { Permission } from "../models111/permissions";
import { RolePermission } from "../models111/RolePermission";
import {
  CreatePermissionRequest,
  EntityStatus,
  PaginationParams,
  PermissionResponse,
  UpdatePermissionRequest,
} from "../types/roles";

export const createPermission = async (
  req: Request<{}, {}, CreatePermissionRequest>,
  res: Response
) => {
  try {
    const { name, key, description } = req.body;

    const existingPermission = await Permission.findOne({
      $or: [{ name }, { key }],
    });

    if (existingPermission) {
      return _error(
        res,
        "Permission with this name or key already exists",
        400
      );
    }

    const newPermission = await Permission.create({
      name,
      key,
      description,
      status: "Active",
    });

    const response: PermissionResponse = {
      id: newPermission.id,
      name: newPermission.name,
      key: newPermission.key,
      description: newPermission.description,
      status: newPermission.status as EntityStatus,
      createdAt: newPermission.createdAt,
    };

    return _success(res, "Permission created successfully", 201, response);
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const getPermissions = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { offset = 0, limit = 10 } = req.query;

    const [permissions, total] = await Promise.all([
      Permission.find({ deletedAt: null })
        .skip(Number(offset))
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
      Permission.countDocuments({ deletedAt: null }),
    ]);

    const response = permissions.map((perm) => ({
      id: perm.id,
      name: perm.name,
      key: perm.key,
      status: perm.status as EntityStatus,
      createdAt: perm.createdAt,
    }));

    return _success(res, "Permissions fetched successfully", 200, {
      rows: response,
      totalCount: total,
    });
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const updatePermission = async (
  req: Request<{ id: string }, {}, UpdatePermissionRequest>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { name, key, description, status } = req.body;

    const permission = await Permission.findByIdAndUpdate(
      id,
      { name, key, description, status },
      { new: true }
    );

    if (!permission) {
      return _error(res, "Permission not found", 404);
    }

    const response: PermissionResponse = {
      id: permission.id,
      name: permission.name,
      key: permission.key,
      description: permission.description,
      status: permission.status as EntityStatus,
      createdAt: permission.createdAt,
    };

    return _success(res, "Permission updated successfully", 200, response);
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const deletePermission = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    // Check if permission is assigned to any role
    const assigned = await RolePermission.exists({
      permissionId: id,
      deletedAt: null,
    });

    if (assigned) {
      return _error(res, "Cannot delete permission assigned to roles", 400);
    }

    const permission = await Permission.findByIdAndUpdate(
      id,
      { deletedAt: new Date() },
      { new: true }
    );

    if (!permission) {
      return _error(res, "Permission not found", 404);
    }

    return _success(res, "Permission deleted successfully", 200, {
      id: permission.id,
    });
  } catch (err: any) {
    return _error(res, err.message);
  }
};
