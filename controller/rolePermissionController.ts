import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import models from "../models/index";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";
import { getPagination, getPaginationData } from "../utils/pagination";
import {
  CreateRolePermissionRequest,
  UpdateRolePermissionRequest,
  RolePermissionResponse,
  PaginationParams,
} from "../types/rolePermission";
import { CONSTANT } from "../utils/constant";

export const assignPermissionToRole = async (
  req: Request<
    {},
    {},
    CreateRolePermissionRequest | CreateRolePermissionRequest[]
  >,
  res: Response
) => {
  try {
    const inputs = Array.isArray(req.body) ? req.body : [req.body];
    const results: RolePermissionResponse[] = [];

    for (const input of inputs) {
      const { roleId, permissionId, isActive } = input;

      const role = await models.Roles.findOne({
        where: { id: roleId, deletedAt: null },
      });

      if (!role) {
        return handleError(
          res,
          `Role with id ${roleId} not found.`,
          input,
          {},
          _statuscode.BAD_REQUEST,
          "Create RolePermission"
        );
      }

      const permission = await models.Permissions.findOne({
        where: { id: permissionId, deletedAt: null },
      });

      if (!permission) {
        return handleError(
          res,
          `Permission with id ${permissionId} not found.`,
          input,
          {},
          _statuscode.BAD_REQUEST,
          "Create RolePermission"
        );
      }

      const existing = await models.RolePermissions.findOne({
        where: { deletedAt: null, roleId, permissionId },
      });

      if (existing) {
        continue;
      }

      const rp = await models.RolePermissions.create({
        roleId,
        permissionId,
        isActive: typeof isActive === "boolean" ? isActive : true,
      });

      results.push({
        id: rp.id,
        roleId: rp.roleId,
        permissionId: rp.permissionId,
        isActive: rp.isActive,
        createdAt: rp.createdAt,
      });
    }

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_CREATION_SUCCESS,
      { assigned: results },
      {},
      _statuscode.CREATED,
      "Create RolePermission"
    );
  } catch (err: any) {
    console.error(err);
    return handleError(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_CREATION_FAILED,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create RolePermission"
    );
  }
};

export const getRolePermissions = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const {
      page,
      size,
      roleId,
      permissionId,
      isActive,
      search,
      sortby,
      sortorder,
    } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: any = { deletedAt: null };
    if (roleId) whereCondition.roleId = roleId;
    if (permissionId) whereCondition.permissionId = permissionId;

    if (typeof isActive !== "undefined") {
      whereCondition.isActive = isActive === "true";
    }

    let includeFilter = {};
    if (typeof search === "string" && search.trim()) {
      const searchCond = createSearchCondition(search.trim(), ["name", "key"]);
      includeFilter = { where: { ...searchCond, deletedAt: null } };
    }

    // Sorting
    const sortField = typeof sortby === "string" ? sortby : "createdAt";
    const sortDir: SortOrder =
      sortorder === SortOrder.ASC || sortorder === SortOrder.DESC
        ? (sortorder as SortOrder)
        : SortOrder.DESC;

    // Fetch & count with join on Permissions
    const result = await models.RolePermissions.findAndCountAll({
      where: whereCondition,
      include: [
        {
          model: models.Permissions,
          ...includeFilter,
          attributes: [
            "id",
            "name",
            "key",
            "description",
            "method",
            "isActive",
          ],
          required: true,
        },
      ],
      limit,
      offset,
      order: [[sortField, sortDir]],
      distinct: true,
    });

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_SUCCESS,
      getPaginationData({ ...result }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List RolePermissions"
    );
  } catch (err: any) {
    console.error("Error fetching role-permission records:", err);
    return handleError(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_FAILED,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List RolePermissions"
    );
  }
};

export const getRolePermissionById = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const rp = await models.RolePermissions.findOne({
      where: { id: id, deletedAt: null },
    });
    if (!rp) {
      return handleError(
        res,
        CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get RolePermission"
      );
    }

    const payload: RolePermissionResponse = {
      id: rp.id,
      roleId: rp.roleId,
      permissionId: rp.permissionId,
      isActive: rp.isActive,
      createdAt: rp.createdAt,
    };

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_SUCCESS,
      payload,
      {},
      _statuscode.SUCCESS,
      "Get RolePermission"
    );
  } catch (err: any) {
    return handleError(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_FAILED,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get RolePermission"
    );
  }
};

export const updateRolePermissionStatus = async (
  req: Request<{ id: string }, {}, UpdateRolePermissionRequest>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    const rp = await models.RolePermissions.findByPk(id);
    if (!rp || rp.deletedAt) {
      return handleError(
        res,
        CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update RolePermission"
      );
    }

    await rp.update({
      isActive: typeof isActive === "boolean" ? isActive : rp.isActive,
    });

    const payload: RolePermissionResponse = {
      id: rp.id,
      roleId: rp.roleId,
      permissionId: rp.permissionId,
      isActive: rp.isActive,
      createdAt: rp.createdAt,
    };

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_UPDATE_SUCCESS,
      payload,
      {},
      _statuscode.SUCCESS,
      "Update RolePermission"
    );
  } catch (err: any) {
    return handleError(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_UPDATE_FAILED,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update RolePermission"
    );
  }
};

export const revokePermissionFromRole = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const rp = await models.RolePermissions.findByPk(id);
    if (!rp || rp.deletedAt) {
      return handleError(
        res,
        CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete RolePermission"
      );
    }

    await rp.update({ deletedAt: new Date() });

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_DELETE_SUCCESS,
      { id: rp.id },
      {},
      _statuscode.SUCCESS,
      "Delete RolePermission"
    );
  } catch (err: any) {
    return handleError(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_DELETE_FAILED,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete RolePermission"
    );
  }
};
