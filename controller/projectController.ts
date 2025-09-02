import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";

import models from "../models/index";
import { PROJECT, USERTYPES } from "../utils/constant";
import { ErrorResponse } from "../types/auth";
import {
  _getError,
  _statuscode,
  SortOrder,
  checkIfProjectExists,
} from "../utils/helper";
import {
  CreateProjectRequest,
  PaginationParams,
  ProjectResponse,
  UpdateProjectRequest,
} from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";
import { Op, Sequelize } from "sequelize";
import { ListProjectsSuccessResponse } from "interfaces/project";

export const validateProjectLimit = async (
  clientId: number,
  req: any,
  res: Response
) => {
  if (req.user.userType === USERTYPES.SUPER_ADMIN) {
    return { exceeded: false };
  }

  const loggedInUser = await models.Users.findByPk(clientId, {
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
  const projectLimit = accessModules?.Project ?? 0;

  const checkProjectCount = await models.Projects.count({
    where: {
      organizationId: loggedInUser.organizationId,
      deletedAt: null,
    },
  });

  if (checkProjectCount >= projectLimit && projectLimit !== "unlimited") {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${projectLimit} projects. Please upgrade your plan to add more projects.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create Project"
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

export const createProject = async (
  req: Request<{}, {}, CreateProjectRequest>,
  res: Response<ProjectResponse | ErrorResponse>
) => {
  try {
    const body: CreateProjectRequest = req.body;

    const clientId = req.user.id;

    const { exceeded } = await validateProjectLimit(+clientId, req, res);
    if (exceeded) return;

    const existing = await checkIfProjectExists(req.user.id, body.name);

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
  res: Response<ListProjectsSuccessResponse | ErrorResponse>
) => {
  try {
    const { page, size, search, sortby, sortorder, clientId, organizationId } =
      req.query;
    const { limit, offset } = getPagination(page, size);
    const trimmedSearch = typeof search === "string" ? search.trim() : "";
    const isSuperAdmin = req.user.userType === USERTYPES.SUPER_ADMIN;
    const isClientAdmin = req.user.userType === USERTYPES.CLIENT_ADMIN;
    const isAdmin = req.user.userType === USERTYPES.ADMIN;
    const isQA = req.user.userType === USERTYPES.QA;

    let whereCondition: { [key: string]: any } = { deletedAt: null };

    // User-based access control
    if (isClientAdmin || isAdmin) {
      const user = await models.Users.findByPk(+req.user.id);
      const clientId = isClientAdmin ? req.user.id : user.clientId;

      const adminUsers = await models.Users.findAll({
        where: {
          clientId: clientId,
          deletedAt: null,
          userType: USERTYPES.ADMIN,
        },
        attributes: ["id"],
      });

      const adminUserIds = adminUsers.map((user) => user.id);

      whereCondition.createdBy = {
        [Op.in]: [clientId, ...adminUserIds],
      };
    }

    if (isQA) whereCondition.assignUser = { [Op.contains]: [req.user.id] };
    if (organizationId) whereCondition.organizationId = organizationId;
    if (isSuperAdmin && clientId) whereCondition.createdBy = clientId;

    // Search filtering
    if (trimmedSearch !== "") {
      whereCondition = {
        ...whereCondition,
        [Op.or]: [
          { name: { [Op.iLike]: `%${trimmedSearch}%` } },
          { description: { [Op.iLike]: `%${trimmedSearch}%` } },
          { tags: { [Op.iLike]: `%${trimmedSearch}%` } },
          { "$user.company_name$": { [Op.iLike]: `%${trimmedSearch}%` } },
          { "$user.organization_id$": { [Op.iLike]: `%${trimmedSearch}%` } },
        ],
      };
    }

    // Sorting logic
    const sortByString = typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder | null =
      sortorder === SortOrder.ASC || sortorder === SortOrder.DESC
        ? sortorder
        : null;

    let orderby: any = [["createdAt", SortOrder.DESC]];
    if (sortByString && sortOrderString) {
      const sortFields: Record<string, any> = {
        fullName: Sequelize.literal(
          `"user"."first_name" || ' ' || "user"."last_name"`
        ),
        uniqueIdentifier: Sequelize.literal(`"user"."unique_identifier"`),
        companyName: Sequelize.literal(`"user"."company_name"`),
        organizationId: Sequelize.literal(
          `CAST(SUBSTRING("ProjectModel"."organization_id" FROM '\\d+$') AS INTEGER)`
        ),
      };
      orderby = [[sortFields[sortByString] || sortByString, sortOrderString]];
    }

    const modelIncludes = [
      {
        model: models.JiraIntegration,
        as: "jiraIntegration",
        attributes: ["status", "jiraBaseUrl", "jiraEmail", "jiraApiToken"],
        required: false,
        where: { deletedAt: null },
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
          "companyName",
        ],
        required: false,
      },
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
      include: [
        ...modelIncludes,
        {
          model: models.Users,
          as: "clientAdmin",
          attributes: ["companyName"],
          required: false,
          where: {
            userType: USERTYPES.CLIENT_ADMIN,
            deletedAt: null,
          },
        },
      ],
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
      attributes: [
        "id",
        "name",
        "description",
        "startDate",
        "endDate",
        "organizationId",
        "assignUser",
      ],
      include: [
        {
          model: models.JiraIntegration,
          as: "jiraIntegration",
          attributes: ["jiraProjectId"],
          required: false,
          where: {
            projectId: id,
            deletedAt: null,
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
      if (req.user.userType === USERTYPES.ADMIN) {
        const loggedInuser = await models.Users.findByPk(+req.user.id, {
          attributes: ["id", "clientId"],
        });
        whereCondition.createdBy = loggedInuser.clientId;
      } else {
        whereCondition.createdBy = req.user.id;
      }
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
