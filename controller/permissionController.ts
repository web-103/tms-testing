import { Request, Response } from "express";
import _ from "lodash";

import { handleError, handleSuccess } from "../utils/responseHandler";
import models from "../models/index";
import {
  CreatePermissionRequest,
  UpdatePermissionRequest,
  PermissionResponse,
  PaginationParams,
} from "../types/permission";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  getClient,
  SortOrder,
} from "../utils/helper";
import { CONSTANT, USERTYPES } from "../utils/constant";
import { getPagination, getPaginationData } from "../utils/pagination";
import { Op, WhereOptions } from "sequelize";
import { PermissionAttributes } from "interfaces/permission";

export const createPermission = async (
  req: Request<{}, {}, CreatePermissionRequest>,
  res: Response
) => {
  try {
    const { subModuleName } = req.body;

    const per = await models.Permissions.findOne({
      where: {
        deletedAt: null,
        subModuleName,
      },
    });

    if (per) {
      return handleError(
        res,
        CONSTANT.PERMISSION.PERMISSION_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Permission"
      );
    }

    await models.Permissions.create(req.body);

    return handleSuccess(
      res,
      CONSTANT.PERMISSION.PERMISSION_CREATION_SUCCESS,
      {},
      {},
      _statuscode.CREATED,
      "Create Permission"
    );
  } catch (err: any) {
    console.error("Error updating role:", err);
    return handleError(
      res,
      CONSTANT.PERMISSION.PERMISSION_CREATION_FAILED,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Permission"
    );
  }
};

export const getPermissions = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size, search, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: any = { deletedAt: null };

    if (typeof search === "string" && search.trim()) {
      const searchCond = createSearchCondition(search.trim(), [
        "displayName",
        "moduleName",
        "subModuleName",
        "routeName",
        "mainModule",
      ]);
      whereCondition = { ...whereCondition, ...searchCond };
    }

    // Sorting
    const sortField = typeof sortby === "string" ? sortby : "createdAt";
    const sortDir: SortOrder =
      sortorder === SortOrder.ASC || sortorder === SortOrder.DESC
        ? (sortorder as SortOrder)
        : SortOrder.DESC;

    // Fetch & count
    const perms = await models.Permissions.findAndCountAll({
      where: whereCondition,
      limit,
      offset,
      order: [[sortField, sortDir]],
      distinct: true,
    });

    return handleSuccess(
      res,
      CONSTANT.PERMISSION.PERMISSION_FETCH_SUCCESS,
      getPaginationData({ ...perms }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List Permissions"
    );
  } catch (err: any) {
    console.error("Error fetching permissions:", err);
    return handleError(
      res,
      CONSTANT.PERMISSION.PERMISSION_FETCH_FAILED,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List Permissions"
    );
  }
};

export const getPermissionById = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    const perm = await models.Permissions.findOne({
      where: { id: +id, deletedAt: null },
    });
    if (!perm) {
      return handleError(
        res,
        CONSTANT.PERMISSION.PERMISSION_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Permission"
      );
    }

    const payload: PermissionResponse = {
      id: perm.id,
      name: perm.name,
      key: perm.key,
      description: perm.description,
      isActive: perm.isActive,
      createdAt: perm.createdAt,
    };

    return handleSuccess(
      res,
      CONSTANT.PERMISSION.PERMISSION_FETCH_BY_ID_SUCCESS,
      payload,
      {},
      _statuscode.SUCCESS,
      "Get Permission"
    );
  } catch (err: unknown) {
    console.error("Error Get Permission By Id:", err);
    return handleError(
      res,
      CONSTANT.PERMISSION.PERMISSION_FETCH_BY_ID_FAILED,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get Permission"
    );
  }
};

export const updatePermission = async (
  req: Request<{ id: string }, {}, UpdatePermissionRequest>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { name, key, description, isActive, method } = req.body;

    const perm = await models.Permissions.findByPk(id);
    if (!perm || perm.deletedAt) {
      return handleError(
        res,
        CONSTANT.PERMISSION.PERMISSION_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Permission"
      );
    }

    await perm.update({
      name,
      key,
      description,
      isActive: isActive,
      method,
    });

    const payload: PermissionResponse = {
      id: perm.id,
      name: perm.name,
      key: perm.key,
      description: perm.description,
      isActive: perm.isActive,
      createdAt: perm.createdAt,
    };

    return handleSuccess(
      res,
      CONSTANT.PERMISSION.PERMISSION_UPDATE_SUCCESS,
      payload,
      {},
      _statuscode.SUCCESS,
      "Update Permission"
    );
  } catch (err: unknown) {
    console.error("Error Get Permission By Id:", err);

    return handleError(
      res,
      CONSTANT.PERMISSION.PERMISSION_UPDATE_FAILED,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Permission"
    );
  }
};

export const deletePermission = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
    const { id } = req.params;

    // Prevent deletion if assigned
    const assigned = await models.RolePermissions.findOne({
      where: { permissionId: +id, deletedAt: null },
    });
    if (assigned) {
      return handleError(
        res,
        CONSTANT.PERMISSION.PERMISSION_DELETE_BLOCKED,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Delete Permission"
      );
    }

    const perm = await models.Permissions.findByPk(id);
    if (!perm || perm.deletedAt) {
      return handleError(
        res,
        CONSTANT.PERMISSION.PERMISSION_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Permission"
      );
    }

    await perm.update({ deletedAt: new Date() });

    return handleSuccess(
      res,
      CONSTANT.PERMISSION.PERMISSION_DELETE_SUCCESS,
      { id: perm.id },
      {},
      _statuscode.SUCCESS,
      "Delete Permission"
    );
  } catch (err: unknown) {
    console.error("Error Delete Permission:", err);

    return handleError(
      res,
      CONSTANT.PERMISSION.PERMISSION_DELETE_FAILED,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete Permission"
    );
  }
};

export const getAllPermissions = async (req: Request, res: Response) => {
  try {
    let whereCondition: WhereOptions<PermissionAttributes> = {
      deletedAt: null,
    };

    if (
      req.user.userType === USERTYPES.CLIENT_ADMIN ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      let clientId;
      if (req.user.userType === USERTYPES.ADMIN) {
        clientId = await getClient(req);
      } else {
        clientId = req.user.id;
      }

      const excludedModules: string[] = ["Plans"];

      const loggedInUser = await models.Users.findByPk(+clientId, {
        include: [
          {
            model: models.UserPlans,
            as: "userPlans",
            required: false,
            where: { deletedAt: null },
            include: [
              {
                model: models.Plan,
                as: "plan",
                required: false,
                where: { deletedAt: null },
              },
            ],
          },
        ],
      });

      if (!loggedInUser?.userPlans?.length) {
        return { exceeded: false };
      }

      const userPlan = loggedInUser.userPlans[0];
      const accessModules = userPlan.accessModules ?? {};

      if (!accessModules.Integrations?.UiAutomation) {
        excludedModules.push(
          "Test Builder",
          "Execute Tests",
          "Execution History",
          "CI-CD Integration"
        );
      }

      if (!accessModules.Wiki) {
        excludedModules.push("Wiki");
      }

      if (!accessModules.AI.Edit) {
        whereCondition = {
          ...whereCondition,
          subModuleName: { [Op.notIn]: ["update_ai_test_case"] },
        };
      }

      whereCondition = {
        ...whereCondition,
        mainModule: { [Op.notIn]: excludedModules },
      };
    }

    const allPermissions = await models.Permissions.findAll({
      where: whereCondition,
    });

    const results = _.groupBy(allPermissions, "mainModule");

    handleSuccess(
      res,
      CONSTANT.PERMISSION.PERMISSION_FETCH_SUCCESS,
      results,
      {},
      _statuscode.SUCCESS,
      "Get All Permissions"
    );
  } catch (error) {
    console.log("Error in getting all permissions", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get All Permissions"
    );
  }
};
