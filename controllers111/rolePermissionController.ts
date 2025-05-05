import { Request, Response } from "express";
import { _success, _error } from "../utils/responseHandler";
import { RolePermission } from "../models111/RolePermission";
import { Role } from "../models111/roles";
import { Permission } from "../models111/permissions";
import {
  AssignPermissionRequest,
  UpdateRolePermissionRequest,
  RolePermissionResponse,
} from "../types/roles";
import { EntityStatus } from "types/roles";

export const assignPermissionToRole = async (
  req: Request<{}, {}, AssignPermissionRequest>,
  res: Response
) => {
  try {
    const { roleId, permissionId } = req.body;

    // Verify role exists
    const role = await Role.findById(roleId);
    if (!role) {
      return _error(res, "Role not found", 404);
    }

    // Verify permission exists
    const permission = await Permission.findById(permissionId);
    if (!permission) {
      return _error(res, "Permission not found", 404);
    }

    // Check if assignment already exists
    const existingAssignment = await RolePermission.findOne({
      roleId,
      permissionId,
      deletedAt: null,
    });

    if (existingAssignment) {
      return _error(res, "Permission already assigned to this role", 400);
    }

    const assignment = await RolePermission.create({
      roleId,
      permissionId,
      status: "Active",
    });

    const response: RolePermissionResponse = {
      id: assignment.id,
      roleId: assignment.roleId.toString(),
      permissionId: {
        id: permission.id,
        name: permission.name,
        key: permission.key,
      },
      status: assignment.status as EntityStatus,
      createdAt: assignment.createdAt,
    };

    return _success(
      res,
      "Permission assigned to role successfully",
      201,
      response
    );
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const getRolePermissions = async (
  req: Request<{ roleId: string }>,
  res: Response
) => {
  try {
    const { roleId } = req.params;

    // Verify role exists
    const role = await Role.findById(roleId);
    if (!role) {
      return _error(res, "Role not found", 404);
    }

    const assignments: any = await RolePermission.find({
      roleId,
      deletedAt: null,
    }).populate({
      path: "permissionId",
      select: "name key description status",
    });

    const response = assignments.map((assignment) => ({
      id: assignment.id,
      roleId: assignment.roleId.toString(),
      permissionId: {
        id: assignment.permissionId.id,
        name: assignment.permissionId.name,
        key: assignment.permissionId.key,
        status: assignment.permissionId.status,
      },
      status: assignment.status as EntityStatus,
      createdAt: assignment.createdAt,
    }));

    return _success(
      res,
      "Role permissions fetched successfully",
      200,
      response
    );
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const updateRolePermissionStatus = async (
  req: Request<{ id: string }, {}, UpdateRolePermissionRequest>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const assignment: any = await RolePermission.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate({
      path: "permissionId",
      select: "name key",
    });

    if (!assignment) {
      return _error(res, "Role-Permission assignment not found", 404);
    }

    const response: RolePermissionResponse = {
      id: assignment.id,
      roleId: assignment.roleId.toString(),
      permissionId: {
        id: assignment.permissionId.id,
        name: assignment.permissionId.name,
        key: assignment.permissionId.key,
      },
      status: assignment.status as EntityStatus,
      createdAt: assignment.createdAt,
    };

    return _success(res, "Role-Permission status updated", 200, response);
  } catch (err: any) {
    return _error(res, err.message);
  }
};

export const revokePermissionFromRole = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const assignment = await RolePermission.findByIdAndUpdate(
      id,
      { deletedAt: new Date() },
      { new: true }
    );

    if (!assignment) {
      return _error(res, "Role-Permission assignment not found", 404);
    }

    return _success(res, "Permission revoked from role", 200, {
      id: assignment.id,
    });
  } catch (err: any) {
    return _error(res, err.message);
  }
};
