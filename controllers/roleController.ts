import { Request, Response } from "express";
import { _success, _error } from "../utils/responseHandler";
import { Role } from "../models/roles";
import { User } from "../models/users";
import {
  CreateRoleRequest,
  UpdateRoleRequest,
  RoleResponse,
  EntityStatus,
  PaginationParams,
} from "../types/roles";
import { RolePermission } from "../models/RolePermission";
import { getPagination, getPaginationData } from "../utils/pagination";
import { _statuscode } from "../utils/helper";

export const createRole = async (
  req: Request<{}, {}, CreateRoleRequest>,
  res: Response
) => {
  try {
    const { name, description } = req.body;

    const existingRole = await Role.findOne({ name });
    if (existingRole) {
      return _error(res, "Role with this name already exists", 400);
    }

    const newRole = await Role.create({
      name,
      description,
      status: "Active",
    });

    const response: RoleResponse = {
      id: newRole.id,
      name: newRole.name,
      description: newRole.description,
      status: newRole.status as EntityStatus,
      createdAt: newRole.createdAt,
    };

    return _success(res, "Role created successfully", 201, response);
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const getRoles = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size } = req.query;

    const { limit, offset } = getPagination(page, size);

    const [roles, total] = await Promise.all([
      Role.find({ deletedAt: null })
        .skip(Number(offset))
        .limit(Number(limit))
        .sort({ createdAt: -1 }),
      Role.countDocuments({ deletedAt: null }),
    ]);

    const response = roles.map((role) => ({
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status as EntityStatus,
      createdAt: role.createdAt,
    }));

    return _success(
      res,
      "Roles fetched successfully",
      _statuscode.SUCCESS,
      getPaginationData({ count: total, rows: response }, page, limit)
    );
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const updateRole = async (
  req: Request<{ id: string }, {}, UpdateRoleRequest>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { name, description, status } = req.body;

    const role = await Role.findByIdAndUpdate(
      id,
      { name, description, status },
      { new: true }
    );

    if (!role) {
      return _error(res, "Role not found", 404);
    }

    const response: RoleResponse = {
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status as EntityStatus,
      createdAt: role.createdAt,
    };

    return _success(
      res,
      "Role updated successfully",
      _statuscode.SUCCESS,
      response
    );
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const deleteRole = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    // Check if role is assigned to any user
    const usersWithRole = await User.exists({ role: id });
    if (usersWithRole) {
      return _error(res, "Cannot delete role assigned to users", 400);
    }

    const role = await Role.findByIdAndUpdate(
      id,
      { deletedAt: new Date() },
      { new: true }
    );

    if (!role) {
      return _error(res, "Role not found", 404);
    }

    // Also remove any role-permission associations
    await RolePermission.updateMany({ roleId: id }, { deletedAt: new Date() });

    return _success(res, "Role deleted successfully", 200, {
      id: role.id,
    });
  } catch (err: any) {
    return _error(res, err.message);
  }
};
