import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import models from "../models/index";
import { _statuscode, createSearchCondition, SortOrder } from "../utils/helper";
import { getPagination, getPaginationData } from "../utils/pagination";
import {
  CreateRolePermissionRequest,
  UpdateRolePermissionRequest,
  PaginationParams,
} from "../types/rolePermission";
import { CONSTANT, USERTYPES } from "../utils/constant";
import { ErrorResponse } from "types/auth";
import {
  AssignPermissionToRoleResponse,
  UpdateRolePermissionStatusResponse,
} from "interfaces/rolePermission";
import { Op } from "sequelize";

export const assignPermissionToRole = async (
  req: Request<{}, {}, CreateRolePermissionRequest>,
  res: Response<AssignPermissionToRoleResponse | ErrorResponse>
) => {
  try {
    await models.RolePermissions.create({
      roleId: req.body.roleId,
      permissionIds: req.body.permissionIds,
    });

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_CREATION_SUCCESS,
      {},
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
    const { page, size, search, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: any = { deletedAt: null };

    if (typeof search == "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "$role_permissions.display_name$",
        "$role_permissions.route_name$",
        "$role_permissions.module_name$",
        "$role_permissions.sub_module_name$",
        "$role_permissions.main_module$",
      ]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }

    // Sorting
    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder | null =
      typeof sortorder === "string" &&
      (sortorder === SortOrder.ASC || sortorder === SortOrder.DESC)
        ? (sortorder as SortOrder)
        : null;

    let orderby: [string, SortOrder][] = [["createdAt", SortOrder.DESC]];

    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    // Fetch & count with join on Permissions
    const result = await models.RolePermissions.findAndCountAll({
      where: whereCondition,
      include: [
        {
          model: models.Permissions,
          as: "role_permissions",
          required: true,
          attributes: {
            exclude: ["updatedAt", "deletedAt"],
          },
        },
      ],
      limit,
      offset,
      order: orderby,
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

    const result = await models.RolePermissions.findOne({
      where: {
        deletedAt: null,
        id,
      },
      include: [
        {
          model: models.Permissions,
          as: "role_permissions",
          required: true,
          attributes: {
            exclude: ["updatedAt", "deletedAt"],
          },
        },
      ],
      distinct: true,
    });
    if (!result) {
      return handleError(
        res,
        CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get RolePermission"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_SUCCESS,
      result,
      {},
      _statuscode.SUCCESS,
      "Get RolePermission"
    );
  } catch (err: unknown) {
    console.error("Error Get Role Permission By Id:", err);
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

const handleRolePermission = async (roleId: string) => {
  const clientAdmins = await models.Users.findAll({
    where: {
      roleId,
      deletedAt: null,
      userType: USERTYPES.CLIENT_ADMIN,
    },
  });

  for (const clientAdmin of clientAdmins) {
    const clientAdminPermissionsEntry = await models.RolePermissions.findOne({
      where: {
        roleId: clientAdmin.roleId,
        deletedAt: null,
      },
    });

    if (!clientAdminPermissionsEntry) continue;

    const clientAdminPermissions = clientAdminPermissionsEntry.permissionIds;

    const adminUsers = await models.Users.findAll({
      where: {
        clientId: clientAdmin.id,
        deletedAt: null,
        userType: USERTYPES.ADMIN,
      },
    });

    for (const adminUser of adminUsers) {
      const adminPermissionEntry = await models.RolePermissions.findOne({
        where: {
          roleId: adminUser.roleId,
          deletedAt: null,
        },
      });

      if (!adminPermissionEntry) continue;

      const adminPermissions = adminPermissionEntry.permissionIds;

      const filteredPermissions = adminPermissions.filter((perm: number) =>
        clientAdminPermissions.includes(perm)
      );

      if (filteredPermissions.length !== adminPermissions.length) {
        await models.RolePermissions.update(
          { permissionIds: filteredPermissions },
          {
            where: {
              roleId: adminUser.roleId,
            },
          }
        );

        console.log(
          `Updated permissions for adminUser ${adminUser.email}:`,
          filteredPermissions
        );
      }
    }
  }
};

export const updateRolePermissionStatus = async (
  req: Request<{ roleId: string }, {}, UpdateRolePermissionRequest>,
  res: Response<UpdateRolePermissionStatusResponse | ErrorResponse>
) => {
  try {
    const { roleId } = req.params;

    await models.RolePermissions.update(
      {
        permissionIds: req.body.permissionIds,
      },
      {
        where: {
          roleId,
        },
      }
    );

    await handleRolePermission(roleId);

    return handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update RolePermission"
    );
  } catch (err: unknown) {
    console.error("Error Update RolePermission Status:", err);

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
  } catch (err: unknown) {
    console.error("Error Update Revoke Permission From Role:", err);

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

export const getRolePermissionByRoleId = async (
  req: Request,
  res: Response
) => {
  try {
    const response = await models.RolePermissions.findAll({
      where: {
        roleId: req.params.roleId,
        deletedAt: null,
      },
    });

    const roles = await models.Roles.findOne({
      where: {
        id: req.params.roleId,
      },
    });

    handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_SUCCESS,
      { response, roles },
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (err: unknown) {
    console.error("Error Get Role Permission By Role Id:", err);
    handleError(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_DELETE_FAILED,
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete RolePermission"
    );
  }
};

export const getRolePermission = async (req: Request, res: Response) => {
  try {
    if (req.user.userType == USERTYPES.SUPER_ADMIN) {
      return handleSuccess(
        res,
        CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_SUCCESS,
        {},
        {},
        _statuscode.SUCCESS,
        ""
      );
    }

    const rolePermissions = await models.RolePermissions.findOne({
      where: { roleId: +req.user.roleId, deletedAt: null },
      attributes: {
        exclude: ["updatedAt", "deletedAt", "createdAt"],
      },
    });

    if (!rolePermissions) {
      return handleError(
        res,
        CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_NOT_FOUND,
        {},
        {},
        404,
        "Not Found"
      );
    }

    const permissions = await models.Permissions.findAll({
      where: {
        id: {
          [Op.in]: rolePermissions.permissionIds,
        },
      },
      attributes: [
        "id",
        "displayName",
        "routeName",
        "subModuleName",
        "mainModule",
      ],
    });

    const role = await models.Roles.findOne({
      where: { id: +req.user.roleId },
      attributes: ["id", "name", "slug"],
    });

    let clientId = req.user.id;
    let whereCondition: any = {
      id: clientId,
      deletedAt: null,
    };

    let accessModules: any = {
      Wiki: true,
      Integrations: {
        jira: true,
        UiAutomation: true,
        CICD: true,
      },
      isExpired: false,
    };

    if (
      req.user.userType === USERTYPES.QA ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const loggedInUser = await models.Users.findByPk(+req.user.id, {});

      const getClientUser = await models.Users.findOne({
        where: {
          id: loggedInUser?.clientId,
        },
      });

      if (getClientUser.userType === USERTYPES.SUPER_ADMIN) {
        return handleSuccess(
          res,
          CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_SUCCESS,
          { permissions, role, accessModules },
          {},
          _statuscode.SUCCESS,
          ""
        );
      }

      whereCondition = {
        organizationId: loggedInUser?.organizationId,
        userType: USERTYPES.CLIENT_ADMIN,
        deletedAt: null,
      };
    }

    const loggedInUser = await models.Users.findOne({
      where: whereCondition,
      include: [
        {
          model: models.UserPlans,
          as: "userPlans",
          required: false,
          where: { isActive: true, deletedAt: null },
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

    if (loggedInUser.userType === USERTYPES.SUPER_ADMIN) {
      accessModules = {
        Wiki: false,
        Integrations: {
          jira: true,
          UiAutomation: false,
          CICD: false,
        },
        isExpired: false,
      };
      for (const p of permissions) {
        if (
          ["Test Builder", "Execute Tests", "Execution History"].includes(
            p.mainModule
          )
        ) {
          accessModules.Integrations.UiAutomation = true;
        }

        if (["CI-CD Integration"].includes(p.mainModule)) {
          accessModules.Integrations.CICD = true;
        }

        if (p.mainModule === "Wiki") {
          accessModules.Wiki = true;
        }
      }
    } else {
      if (!loggedInUser?.userPlans?.length) {
        return { exceeded: false };
      }
      const now = new Date();

      const userPlan = loggedInUser.userPlans[0];
      const createdAt = new Date(userPlan.createdAt);
      const numberOfDays = Number(userPlan.numberOfDays || 0);

      const expiryDate = new Date(createdAt);
      expiryDate.setDate(expiryDate.getDate() + numberOfDays);
      accessModules = userPlan.accessModules;

      const isExpired = now > expiryDate;
      accessModules.isExpired = isExpired;

      accessModules = accessModules ?? {};
    }

    handleSuccess(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_SUCCESS,
      { permissions, role, accessModules },
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (err: unknown) {
    console.error("Error Get Role Permission By Role Id:", err);
    handleError(
      res,
      CONSTANT.ROLE_PERMISSION.ROLE_PERMISSION_FETCH_BY_ID_SUCCESS,
      {},
      {},
      _statuscode.SERVER_ERROR,
      ""
    );
  }
};
