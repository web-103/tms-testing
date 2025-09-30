import { Request, Response } from "express";
import { handleSuccess, handleError } from "../utils/responseHandler";
import { CreateRoleRequest, UpdateRoleRequest } from "../types/roles";
import { getPagination, getPaginationData } from "../utils/pagination";
import {
  _statuscode,
  assignOrganizationId,
  createSearchCondition,
  getCommonCreatedByCondition,
  SortOrder,
} from "../utils/helper";
import { AUTH, CONSTANT, USERTYPES } from "../utils/constant";
import models from "../models/index";
import { PaginationParams } from "types/projects";
import { ErrorResponse } from "types/auth";
import {
  CreateRoleSuccessResponse,
  DeleteRoleSuccessResponse,
  GetRoleByIdResponse,
  GetRolesSuccessResponse,
  ListRolesResponse,
  UpdateRoleSuccessResponse,
} from "interfaces/roles";
import { Op } from "sequelize";

export const createRole = async (
  req: Request<{}, {}, CreateRoleRequest>,
  res: Response<CreateRoleSuccessResponse | ErrorResponse>
) => {
  try {
    const { name, description } = req.body;

    const existingRole = await models.Roles.findOne({
      where: {
        name: name,
        createdBy: req.user.id,
        deletedAt: null,
      },
    });

    if (existingRole) {
      return handleError(
        res,
        CONSTANT.ROLE.ROLE_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        CONSTANT.ROLE.ROLE_ALREADY_EXISTS
      );
    }

    const newRole = await models.Roles.create({
      name,
      description: description || "",
      slug: name.replace(/\s+/g, "_"),
      displayRegister: false,
      displayLogin: false,
      createdBy: req.user.id,
    });

    assignOrganizationId(req.user, newRole);

    newRole.save();
    return handleSuccess(
      res,
      CONSTANT.ROLE.ROLE_CREATION_SUCCESS,
      { id: newRole.id },
      {},
      _statuscode.CREATED,
      "Create Role"
    );
  } catch (err: any) {
    console.log("error ", err);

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
  res: Response<GetRolesSuccessResponse | ErrorResponse>
) => {
  try {
    const { page, size, search, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    let whereCondition: { [key: string]: any } = {
      deletedAt: null,
      createdBy: req.user.id,
    };

    const createdBy = await getCommonCreatedByCondition(req.user);
    whereCondition = {
      ...whereCondition,
      ...createdBy,
    };

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "name",
        "description",
      ]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }

    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder | null =
      typeof sortorder === "string" &&
      (sortorder === SortOrder.ASC || sortorder === SortOrder.DESC)
        ? (sortorder as SortOrder)
        : null;

    let orderby: any = [["createdAt", SortOrder.DESC]];

    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    const roles = await models.Roles.findAndCountAll({
      where: whereCondition,
      attributes: ["id", "name", "createdAt"],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    return handleSuccess(
      res,
      CONSTANT.ROLE.ROLE_FETCH_SUCCESS,
      getPaginationData({ ...roles }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "Roles listing"
    );
  } catch (err: any) {
    console.error("Error Listing Roles Details", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get Roles List"
    );
  }
};

export const listRoles = async (
  req: Request,
  res: Response<ListRolesResponse | ErrorResponse>
) => {
  let whereCondition: { [key: string]: any } = {
    deletedAt: null,
    createdBy: req.user.id,
  };

  const createdBy = await getCommonCreatedByCondition(req.user);
  whereCondition = {
    ...whereCondition,
    ...createdBy,
  };

  const roles = await models.Roles.findAll({
    where: whereCondition,
    attributes: ["id", "name", "slug"],
  });

  return handleSuccess(
    res,
    CONSTANT.ROLE.ROLE_FETCH_SUCCESS,
    roles,
    {},
    _statuscode.SUCCESS,
    "List DropDown Role"
  );
};

export const updateRole = async (
  req: Request<{ id: string }, {}, UpdateRoleRequest>,
  res: Response<UpdateRoleSuccessResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    if (name != null) {
      const existingRole = await models.Roles.findOne({
        where: {
          name,
          deletedAt: null,
        },
      });

      if (existingRole) {
        return handleError(
          res,
          CONSTANT.ROLE.ROLE_ALREADY_EXISTS,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          CONSTANT.ROLE.ROLE_ALREADY_EXISTS
        );
      }
    }

    const [affectedRows] = await models.Roles.update(
      { name, description, isActive },
      {
        where: { id },
      }
    );

    if (affectedRows === 0) {
      return handleError(
        res,
        CONSTANT.ROLE.ROLE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Role"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.ROLE.ROLE_UPDATE_SUCCESS,
      "",
      {},
      _statuscode.SUCCESS,
      "Update Role"
    );
  } catch (err: unknown) {
    console.error("Error updating role:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Updating Role`,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Role"
    );
  }
};

export const deleteRole = async (
  req: Request<{ id: string }>,
  res: Response<DeleteRoleSuccessResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const isRoleExists = await models.Roles.findOne({
      where: {
        id: id,
        deletedAt: null,
      },
    });

    if (!isRoleExists) {
      return handleError(
        res,
        CONSTANT.ROLE.ROLE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Delete Role"
      );
    }

    if (isRoleExists.slug === USERTYPES.SUPER_ADMIN) {
      const count = await models.Roles.count({
        where: {
          deletedAt: null,
          slug: USERTYPES.SUPER_ADMIN,
        },
      });

      if (count <= 1) {
        return handleError(
          res,
          CONSTANT.AUTH.CANNOT_DELETE_LAST_SUPER_ADMIN,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          "At least one QA is required"
        );
      }
    }

    if (isRoleExists.slug === USERTYPES.CLIENT_ADMIN) {
      const count = await models.Roles.count({
        where: {
          deletedAt: null,
          slug: USERTYPES.SUPER_ADMIN,
        },
      });

      if (count <= 1) {
        return handleError(
          res,
          CONSTANT.AUTH.CANNOT_DELETE_LAST_SUPER_ADMIN,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          "At least one QA is required"
        );
      }
    }

    if (isRoleExists.slug === USERTYPES.QA) {
      const count = await models.Roles.count({
        where: {
          deletedAt: null,
          slug: USERTYPES.QA,
        },
      });

      if (count <= 1) {
        return handleError(
          res,
          CONSTANT.AUTH.CANNOT_DELETE_LAST_QA,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          "At least one QA is required"
        );
      }
    }

    const role = await models.Roles.update(
      {
        deletedAt: new Date(),
      },
      {
        where: {
          id: id,
        },
      }
    );

    if (!role) {
      return handleError(
        res,
        CONSTANT.ROLE.ROLE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Delete Role"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.ROLE.ROLE_DELETE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Delete Role"
    );
  } catch (err: any) {
    console.error("Error in deleteRole:", err);

    return handleError(
      res,
      CONSTANT.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete Role"
    );
  }
};

export const getRoleId = async (
  req: Request<{ id: string }, {}, {}>,
  res: Response<GetRoleByIdResponse | ErrorResponse>
) => {
  try {
    const roleData = await models.Roles.findOne({
      where: {
        id: req.params.id,
        deletedAt: null,
      },
      attributes: ["id", "name"],
    });

    const updatedroleData = roleData.get({ plain: true });

    delete updatedroleData.description;

    return handleSuccess(
      res,
     CONSTANT.ROLE.ROLE_FETCH_BY_ID_SUCCESS,
      roleData,
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.error("Error in getRoleId:", error);

    return handleError(
      res,
      CONSTANT.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Role by id"
    );
  }
};
