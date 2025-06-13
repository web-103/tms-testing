import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";

import models from "../models/index";
import { PROJECT, USERTYPES } from "../utils/constant";
import { ErrorResponse } from "../types/auth";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";
import {
  CreateProjectRequest,
  PaginationParams,
  ProjectResponse,
  UpdateProjectRequest,
} from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";
import { col, fn, Op, Sequelize, where } from "sequelize";

export const createProject = async (
  req: Request<{}, {}, CreateProjectRequest>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const body: CreateProjectRequest = req.body;
    const normalizedName = body.name.toLowerCase();

    const existing = await models.Projects.findOne({
      where: {
        [Op.and]: [
          where(fn("lower", col("name")), normalizedName),
          { deletedAt: null },
          { createdBy: req.user.id },
        ],
      },
    });

    if (existing) {
      return handleError(
        res,
        PROJECT.PROJECT_ALREADY_EXISTS,
        body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Project"
      );
    }

    await models.Projects.create({
      ...body,
      createdBy: +req.user.id,
      organizationId: req.user.organizationId,
      isArchived: true,
    });

    return handleSuccess(
      res,
      PROJECT.PROJECT_CREATION_SUCCESS,
      {},
      {},
      _statuscode.CREATED,
      "Create Project"
    );
  } catch (error) {
    console.log("Error in create project", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Project"
    );
  }
};

export const listProjects = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size, search, sortby, sortorder, clientId } = req.query;
    const { limit, offset } = getPagination(page, size);

    let whereCondition: {
      deletedAt: null;
      createdBy?: string;
      clientId?: string;
      assignUser?: string | { [key: symbol]: string[] };
      organizationId?: string;
    } = { deletedAt: null };

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      whereCondition.createdBy = req.user.id;
    }
    if (req.user.userType === USERTYPES.QA) {
      whereCondition.assignUser = {
        [Op.contains]: [req.user.id],
      };
    }

    if (req.query.organizationId) {
      whereCondition.organizationId = req.query.organizationId;
    }

    if (req.user.userType === USERTYPES.SUPER_ADMIN && clientId) {
      whereCondition.createdBy = clientId;
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(
        search.trim(),
        ["name", "description", "tags"],
        req.user.userType === USERTYPES.SUPER_ADMIN ? true : false
      );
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
      if (sortByString === "fullName") {
        orderby = [
          [
            Sequelize.literal(
              `"user"."first_name" || ' ' || "user"."last_name"`
            ),
            sortOrderString,
          ],
        ];
      } else if (sortByString === "uniqueIdentifier") {
        orderby = [
          [Sequelize.literal(`"user"."unique_identifier"`), sortOrderString],
        ];
      }else if (sortByString === "companyName") {
        orderby = [
          [Sequelize.literal(`"user"."company_name"`), sortOrderString],
        ];
      } else {
        orderby = [[sortByString, sortOrderString]];
      }
    }
    const includes: any[] = [
      [
        Sequelize.literal(`(
      SELECT COUNT(*)
      FROM "modules" AS md
      WHERE md."project_id" = "ProjectModel"."id"
      AND md."deleted_at" IS NULL
    )`),
        "modulesCount",
      ],
    ];

    const modelIncludes: any[] = [
      {
        model: models.JiraIntegration,
        as: "jiraIntegration",
        attributes: ["status", "jiraBaseUrl", "jiraEmail", "jiraApiToken"],
        required: false,
        where: {
          deletedAt: null, 
        },
      },
      {
        model: models.Users,
        as: "user",
        attributes: [
          "uniqueIdentifier",
          [
            Sequelize.literal(
              `"user"."first_name" || ' ' || "user"."last_name"`
            ),
            "fullName",
          ],
          "companyName"
        ],
        required: false,
      }
    ];

    const projects = await models.Projects.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["assignUser", "updatedAt", "deletedAt"],
        include: [
          [
            Sequelize.literal(`(
                      SELECT COUNT(*)
                      FROM "modules" AS md
                      WHERE md."project_id" = "ProjectModel"."id"
                      AND md."deleted_at" IS NULL
                    )`),
            "modulesCount",
          ],
        ],
      },
      include: modelIncludes,
      limit,
      offset,
      order: orderby,
      distinct: true,
    });

    handleSuccess(
      res,
      "Project Fetched successfully",
      getPaginationData({ ...projects }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "Project listing"
    );
  } catch (error) {
    console.error("list project error:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List All Projects"
    );
  }
};

export const viewProject = async (
  req: Request<{ id: string }>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    let whereCondition: any = {
      deletedAt: null,
    };

    if (req.user.userType != USERTYPES.SUPER_ADMIN) {
      if (req.user.userType === USERTYPES.QA) {
        whereCondition[Op.or] = [
          {
            assignUser: {
              [Op.contains]: [req.user.id],
            },
          },
        ];
      } else {
        whereCondition[Op.or] = [
          { createdBy: req.user.id },
          {
            assignUser: {
              [Op.contains]: [req.user.id],
            },
          },
        ];
      }
    }

    const project = await models.Projects.findOne({
      where: {
        deletedAt: null,
        id, 
      },
      include: [
        {
          model: models.JiraIntegration,
          as: "jiraIntegration", 
          attributes: ["jiraProjectId"],
          required: false, 
          where: {
            projectId: id, 
            deletedAt: null
          },
        },
      ],
    });

    
    handleSuccess(
      res,
      PROJECT.PROJECT_FETCH_BY_ID_SUCCESS,
      project,
      {},
      _statuscode.SUCCESS,
      "Get Project by ID"
    );
  } catch (error) {
    console.log("Error in getting project by id", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Get Project by ID"
    );
  }
};

export const getProjects = async (
  req: Request<{ id: string }>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const whereCondition: { [key: string]: any } = {
      deletedAt: null,
    };

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      whereCondition.createdBy = req.user.id;
    }

    const roles = await models.Projects.findAll({
      where: whereCondition,
      attributes: ["id", "name"],
    });

    return handleSuccess(
      res,
      PROJECT.PROJECT_FETCH_SUCCESS,
      roles,
      {},
      _statuscode.SUCCESS,
      "List Projects"
    );
  } catch (error) {
    console.log("Error in getting project listing", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Projects"
    );
  }
};

export const deleteProject = async (
  req: Request<{ id: string }>,
  res: Response<{ id: string } | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    let whereCondition: any = {
      deletedAt: null,
    };

    if (req.user.userType != USERTYPES.SUPER_ADMIN) {
      whereCondition.createdBy = req.user.id;
    }
    const project = await models.Projects.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.SUCCESS,
        "Delete Project"
      );
    }

    await models.Projects.update(
      {
        deletedAt: new Date(),
      },
      {
        where: {
          id,
        },
      }
    );

    handleSuccess(
      res,
      PROJECT.PROJECT_DELETE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Delete Project"
    );
  } catch (error) {
    console.log("Error in delete project", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete Project"
    );
  }
};

export const updateProject = async (
  req: Request<
    { id: string },
    {},
    UpdateProjectRequest & { assignUser?: number[] }
  >,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const { assignUser, ...body } = req.body;

    // Convert assignUser elements to numbers if assignUser is present
    const assignUserIds: number[] = Array.isArray(assignUser)
      ? assignUser.map((u) => Number(u))
      : undefined;

    let whereCondition: any = {
      deletedAt: null,
    };
    if (req.user.userType != USERTYPES.SUPER_ADMIN) {
      whereCondition.createdBy = req.user.id;
    }
    const project = await models.Projects.findOne({
      where: { id, ...whereCondition },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.SUCCESS,
        "Update Project"
      );
    }

    // Prepare update data, assignUser will overwrite if defined
    const updateData = {
      ...body,
      ...(assignUserIds !== undefined && { assignUser: assignUserIds }),
    };

    await models.Projects.update(updateData, { where: { id } });

    handleSuccess(
      res,
      PROJECT.PROJECT_UPDATE_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Update Project"
    );
  } catch (error) {
    console.log("Error in update project", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Project"
    );
  }
};
