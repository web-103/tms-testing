import { Request, Response } from "express";
import {
  _success,
  _error,
  handleSuccess,
  handleError,
} from "../utils/responseHandler";
import { Role } from "../models111/roles";
import { User } from "../models111/users";
import {
  CreateRoleRequest,
  UpdateRoleRequest,
  RoleResponse,
  EntityStatus,
  PaginationParams,
} from "../types/roles";
import { RolePermission } from "../models111/RolePermission";
import { getPagination, getPaginationData } from "../utils/pagination";
import { _statuscode } from "../utils/helper";
import { AUTH } from "../utils/constant";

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

    handleSuccess(
      res,
      "ROLE_CREATED_SUCESS",
      response,
      {},
      _statuscode.SUCCESS,
      "Create Role"
    );
    return;
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Role"
    );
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

    return handleSuccess(
      res,
      "ROLE_FETCH_SUCCESS",
      getPaginationData({ count: total, rows: response }, page, limit),
      {},
      _statuscode.SUCCESS,
      "List Roles"
    );
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Role"
    );
  }
};

export const updateRole = async (
  req: Request<{ id: string }, {}, UpdateRoleRequest>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    console.log(" hhjhn ", id);

    const role = await Role.findByIdAndUpdate(
      id,
      { name, description, status },
      { new: true }
    );

    if (!role) {
      return handleError(
        res,
        "Role Not found",
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "List Role"
      );
    }

    const response: RoleResponse = {
      id: role.id,
      name: role.name,
      description: role.description,
      status: role.status as EntityStatus,
      createdAt: role.createdAt,
    };

    handleSuccess(
      res,
      "ROLE_UPDATE_SUCCESs",
      response,
      {},
      _statuscode.SUCCESS,
      "Update Role"
    );
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Role"
    );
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
      return handleError(
        res,
        "Cannot delete role assigned to users",
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Delete Role"
      );
    }

    const role = await Role.findByIdAndUpdate(
      id,
      { deletedAt: new Date() },
      { new: true }
    );

    if (!role) {
      return handleError(
        res,
        "Role not found",
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Delete Role"
      );
    }

    // Also remove any role-permission associations
    await RolePermission.updateMany({ roleId: id }, { deletedAt: new Date() });

    handleSuccess(
      res,
      "ROLE_DELETE_SUCCESS",
      {},
      {},
      _statuscode.SUCCESS,
      "Delete Role"
    );
  } catch (err: any) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Role"
    );
  }
};
