import { Request, Response } from "express";
import { col, fn, Op, Sequelize, where } from "sequelize";
import models from "../models/index";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT, PROJECT, _statuscode, USERTYPES } from "../utils/constant";
import { getPagination, getPaginationData } from "../utils/pagination";
import { ErrorResponse, PaginationParams } from "../types/projects";
import {
  ModuleRequest,
  UpdateModuleRequest,
  ListModuleResponse,
  CreateModuleResponse,
  ListModuleDropdownRequestQuery,
  ListModuleDropdownResponse,
  UpdateModuleResponse,
  DeleteModuleSuccessResponse,
  GetModuleByIdResponse,
} from "../types/module";
import {
  createSearchCondition,
  generateOrderBy,
  isAccessibleRoute,
  SortOrder,
} from "../utils/helper";
import {
  allowAccess,
  commonProjectQuery,
} from "./../services/commonQueryServices";

export const createModule = async (
  req: Request<{}, {}, ModuleRequest>,
  res: Response<CreateModuleResponse | ErrorResponse>
) => {
  try {
    const { name, description, projectId } = req.body;
    const userId = req.user.id;

    const project = await models.Projects.findOne({
      where: {
        id: +projectId,
        deletedAt: null,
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

    const projectCount = await models.Modules.findAndCountAll({
      where: {
        projectId: +projectId,
        deletedAt: null,
      },
      order: [["id", "DESC"]],
    });

    const normalizedName = name.toLowerCase();

    const existingModule = await models.Modules.findOne({
      where: {
        [Op.and]: [
          where(fn("lower", col("name")), normalizedName),
          { deletedAt: null },
          { projectId: +projectId },
        ],
      },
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
    const initials = project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    const tempName = `${initials}-M-temp`;

    const result = await models.Modules.create({
      name: name,
      description,
      projectId,
      createdBy: +userId,
      moduleIdentifier: tempName,
    });

    let finalName: string;
    const alphaCode = name.substring(0, 3).toUpperCase();

    if (
      !projectCount ||
      projectCount.count === 0 ||
      !projectCount.rows[0]?.moduleIdentifier
    ) {
      finalName = `MOD-${alphaCode}-001`;
    } else {
      const lastIdentifier = projectCount.rows[0].moduleIdentifier;
      const parts = lastIdentifier.split("-");
      const lastNumber = parseInt(parts[parts.length - 1], 10) || 0;
      const nextNumber = lastNumber + 1;
      const randomSuffix = String(nextNumber).padStart(3, "0");
      finalName = `MOD-${alphaCode}-${randomSuffix}`;
    }

    result.moduleIdentifier = finalName;
    await result.save();

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_CREATION_SUCCESS,
      {},
      {},
      _statuscode.CREATED,
      "Create New Module"
    );
  } catch (err: any) {
    console.error("Error Creating New Module", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Create New Module`,
      req.body,
      {},
      _statuscode.ERROR,
      "Create New Module"
    );
  }
};

export const listModule = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response<ListModuleResponse | ErrorResponse>
) => {
  try {
    const { page, size, search, sortby, sortorder, projectId } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    let whereCondition: {
      deletedAt: null;
      created_by?: string;
      projectId?: number;
      assignUser?: string | { [key: symbol]: any };
    } = { deletedAt: null };

    if (projectId) {
      whereCondition.projectId = projectId;
    }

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

    let commonQuery;

    if (req.user.userType === USERTYPES.ADMIN) {
      const loggedInuser = await models.Users.findByPk(+req.user.id, {
        attributes: ["id", "clientId"],
      });

      commonQuery = await commonProjectQuery(loggedInuser.clientId);
    } else {
      commonQuery = await commonProjectQuery(req.user.id);
    }

    let projectWhereCondition;

    if (req.user.userType !== USERTYPES.SUPER_ADMIN) {
      projectWhereCondition = {
        deletedAt: null,
        ...commonQuery,
      };

      const adminUsers = await models.Users.findAll({
        where: {
          clientId: req.user.id,
          deletedAt: null,
          userType: USERTYPES.ADMIN,
        },
        attributes: ["id"],
      });

      const adminUserIds = adminUsers.map((user) => user.id);
      const userIds = [req.user.id, ...adminUserIds];

      commonQuery = await commonProjectQuery(req.user.id);

      projectWhereCondition = {
        deletedAt: null,
        [Op.or]: [
          {
            createdBy: {
              [Op.in]: userIds,
            },
          },
          ...commonQuery[Op.or].filter((q) => !q.createdBy),
        ],
      };
    } else {
      projectWhereCondition = {
        deletedAt: null,
      };
    }

    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder | null =
      typeof sortorder === "string" &&
      (sortorder === SortOrder.ASC || sortorder === SortOrder.DESC)
        ? (sortorder as SortOrder)
        : null;

    let orderby: any;

    if (sortByString === "moduleIdentifier") {
      orderby = [["moduleIdentifier", sortOrderString || SortOrder.DESC]];
    } else if (sortByString === "name") {
      orderby = [["name", sortOrderString || SortOrder.DESC]];
    } else {
      orderby = await generateOrderBy({
        sortBy: sortByString,
        sortOrder: sortOrderString,
        userFields: ["first_name", "last_name", "unique_identifier"],
        modelAliasMap: {
          user: models.Users,
        },
        fallbackSortFn: async () => [["createdAt", SortOrder.DESC]],
      });
    }

    const modules = await models.Modules.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["updatedAt", "deletedAt"],
        // include: [
        //   [
        //     Sequelize.literal(`(
        //       SELECT COUNT(*)
        //       FROM "test_suites" AS ts
        //       WHERE ts."module_id" = "ModuleModel"."id"
        //       AND ts."deleted_at" IS NULL
        //     )`),
        //     "testSuitesCount",
        //   ],
        // ],
      },
      include: [
        {
          association: "project",
          attributes: ["id", "name"],
          where: projectWhereCondition,
        },
        {
          model: models.Users,
          as: "user",
          attributes: ["id", "first_name", "last_name", "unique_identifier"],
        },
      ],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      "Module Fetched successfully",
      getPaginationData({ ...modules }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "Module listing"
    );
  } catch (err: any) {
    console.error("Error Listing Module Details", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get Module List"
    );
  }
};

export const listModuleDropdown = async (
  req: Request<{}, {}, {}, ListModuleDropdownRequestQuery>,
  res: Response<ListModuleDropdownResponse | ErrorResponse>
) => {
  try {
    const { search } = req.query;
    let whereCondition: {
      deletedAt: null;
      projectId?: number;
      moduleIdentifier?: string | { [key: symbol]: string };
    } = { deletedAt: null };

       const isAccess = await isAccessibleRoute(req.user, req.query.projectId);
    
        if (!isAccess) {
          return handleError(
            res,
            "User does not have access to this project",
            req.body,
            {},
            _statuscode.FORBIDDEN,
            "Get Dashboard Project Counts"
          );
        }
    

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "name",
        "moduleIdentifier",
      ]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }
    if (req.query.projectId) {
      whereCondition.projectId = Number(req.query.projectId);
    }

    if (req.query.moduleIdentifier) {
      whereCondition.moduleIdentifier = {
        [Op.iLike]: `%${req.query.moduleIdentifier}%`,
      };
    }
    const modules = await models.Modules.findAll({
      where: whereCondition,
      attributes: [
        "id",
        "name",
        "moduleIdentifier",
        [
          Sequelize.literal(`(
        SELECT COUNT(*)
        FROM "test_case" AS "testCases"
        WHERE "testCases"."module_id" = "ModuleModel"."id"
          AND "testCases"."deleted_at" IS NULL
      )`),
          "testCaseCount",
        ],
      ],
      order: [["name", "ASC"]],
    });

    handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_FETCH_SUCCESS,
      modules,
      {},
      _statuscode.SUCCESS,
      "Module dropdown"
    );
  } catch (err: any) {
    console.error("Error fetching module dropdown", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get Module Dropdown"
    );
  }
};

export const updateModule = async (
  req: Request<{ id: string }, {}, UpdateModuleRequest>,
  res: Response<UpdateModuleResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const { name, description, projectId } = req.body;

    let whereCondition: {
      deletedAt: null;
      createdBy?: string;
      assignUser?: string | { [key: symbol]: string[] };
    } = { deletedAt: null };

    if (!req.user.userType) {
      return handleError(
        res,
        CONSTANT.USER.USER_TYPE_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.USER.USER_TYPE_FOUND
      );
    } else {
      whereCondition = await allowAccess(
        "",
        req.user.userType,
        req.user.id,
        whereCondition
      );
    }

    const moduleToUpdate = await models.Modules.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: [
        { model: models.Projects, as: "project", where: whereCondition },
      ],
    });

    if (!moduleToUpdate) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.MODULE.MODULE_NOT_FOUND
      );
    }

    if (projectId && projectId !== moduleToUpdate.projectId) {
      const project = await models.Projects.findOne({
        where: {
          id: projectId,
          deletedAt: null,
        },
      });

      if (!project) {
        return handleError(
          res,
          PROJECT.PROJECT_NOT_FOUND,
          req.body,
          {},
          _statuscode.NOT_FOUND,
          PROJECT.PROJECT_NOT_FOUND
        );
      }

      moduleToUpdate.projectId = projectId;
    }

    if (name && name !== moduleToUpdate.name) {
      const existingModule = await models.Modules.findOne({
        where: {
          name,
          deletedAt: null,
          projectId: +projectId,
        },
      });

      if (existingModule && existingModule.id !== id) {
        return handleError(
          res,
          CONSTANT.MODULE.MODULE_ALREADY_EXISTS,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          CONSTANT.MODULE.MODULE_ALREADY_EXISTS
        );
      }

      moduleToUpdate.name = name;
    }

    moduleToUpdate.description = description ?? moduleToUpdate.description;

    await moduleToUpdate.save();

    // Refetch updated with association
    const updatedModule = await models.Modules.findOne({
      where: { id },
      include: [{ model: models.Projects, as: "project" }],
    });

    const response = {
      id: updatedModule?.id,
      name: updatedModule?.name,
      description: updatedModule?.description,
      projectId: updatedModule?.project,
      createdBy: updatedModule?.createdBy,
    };

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update Module"
    );
  } catch (err: any) {
    console.error("Error Updating Module", err);

    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Update Module"
    );
  }
};

export const deleteModule = async (
  req: Request<{ id: string }>,
  res: Response<DeleteModuleSuccessResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const commonQuery = await commonProjectQuery(req.user.id);
    const whereCondition = {
      deletedAt: null,
      ...commonQuery,
    };

    const module = await models.Modules.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: [
        {
          model: models.Projects,
          as: "project",
          required: true,
          where: whereCondition,
        },
      ],
    });

    if (!module) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.MODULE.MODULE_NOT_FOUND
      );
    }

    await module.update({ deletedAt: new Date() });

    // Soft deleting all associated TestCases of the module
    await models.TestCase.update(
      { deletedAt: new Date() },
      {
        where: {
          moduleId: id,
          deletedAt: null,
        },
      }
    );

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_DELETE_SUCCESS,
      { id: module.id },
      {},
      _statuscode.SUCCESS,
      "Delete Module"
    );
  } catch (err) {
    console.error("Error Deleting Module", err);
    return handleError(
      res,
      `${CONSTANT.MODULE.MODULE_DELETE_FAILED} - ${CONSTANT.MODULE.MODULE_DELETE_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Delete Module"
    );
  }
};

export const getModule = async (
  req: Request<{ id: string }>,
  res: Response<GetModuleByIdResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    let commonQuery;
    let whereCondition;

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      whereCondition = {
        deletedAt: null,
        ...commonQuery,
      };

      const adminUsers = await models.Users.findAll({
        where: {
          clientId: req.user.id,
          deletedAt: null,
          userType: USERTYPES.ADMIN,
        },
        attributes: ["id"],
      });

      const adminUserIds = adminUsers.map((user) => user.id);
      const userIds = [req.user.id, ...adminUserIds];

      commonQuery = await commonProjectQuery(req.user.id);

      whereCondition = {
        deletedAt: null,
        [Op.or]: [
          {
            createdBy: {
              [Op.in]: userIds,
            },
          },
          ...commonQuery[Op.or].filter((q) => !q.createdBy),
        ],
      };

      console.dir(whereCondition, { depth: null });
    } else if (req.user.userType === USERTYPES.ADMIN) {
      whereCondition = { deletedAt: null };
    } else {
      commonQuery = await commonProjectQuery(req.user.id);
    }

    if (req.user.userType !== USERTYPES.SUPER_ADMIN) {
    } else {
      whereCondition = {
        deletedAt: null,
      };
    }

    const module = await models.Modules.findOne({
      where: {
        id,
        deletedAt: null,
      },
      attributes: {
        include: [
          [
            Sequelize.literal(`(
          SELECT COUNT(*)
          FROM "test_case" AS "testCases"
          WHERE "testCases"."module_id" = "ModuleModel"."id"
            AND "testCases"."deleted_at" IS NULL
        )`),
            "testCaseCount",
          ],
        ],
      },
      include: [
        {
          model: models.Projects,
          as: "project",
          required: true,
          where: whereCondition,
          attributes: ["id", "name"],
        },
        {
          model: models.TestCase,
          as: "testCases",
          required: false,
          attributes: [
            "id",
            "testCaseIdentifier",
            "title",
            "expectedOutcome",
            "status",
            "testCaseType",
          ],
          where: {
            deletedAt: null,
          },
        },
      ],
    });

    if (!module) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.MODULE.MODULE_NOT_FOUND
      );
    }

    // get all testCaseIds from the module
    const testCaseIds = module.testCases.map((tc) => tc.id);

    // fetch scripts for these test cases
    const scripts = await models.PlaywrightScript.findAll({
      where: {
        testCaseId: { [Op.in]: testCaseIds },
        deletedAt: null,
      },
      attributes: ["id", "testCaseId"],
    });

    const scriptMap = new Map(scripts.map((s) => [s.testCaseId, s.id]));

    const testCasesWithFlag = module.testCases.map((tc) => {
      const scriptId = scriptMap.get(tc.id);
      return {
        ...tc.toJSON(),
        automated: Boolean(scriptId),
        playwrightScript: scriptId ? { id: scriptId } : null,
      };
    });

    const moduleResponse = {
      id: module.id,
      name: module.name,
      description: module.description,
      createdBy: module.createdBy,
      testCaseCount: module.get("testCaseCount"),
      moduleIdentifier: module.moduleIdentifier,
      projectId: module.project,
      testCase: testCasesWithFlag,
    };

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_FETCH_SUCCESS,
      moduleResponse,
      {},
      _statuscode.SUCCESS,
      "Get Module By Id"
    );
  } catch (error) {
    console.error("Error fetching Module By Id:", error);
    return handleError(
      res,
      `${CONSTANT.MODULE.MODULE_DELETE_FAILED} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get Module By Id"
    );
  }
};
