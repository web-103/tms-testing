import { Op, Sequelize } from "sequelize";
import { USERTYPES } from "./constant";
import models from "../models/index";

export const _statuscode: Record<string, number> = {
  CREATED: 201,
  SUCCESS: 200,
  BAD_REQUEST: 400,
  UNAUTHORISED: 401,
  VALIDATION_ERROR: 422,
  SERVER_ERROR: 500,
  EXPIRED_STATUS_CODE: 410,
  NO_CONTENT: 204,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  FORBIDDEN: 403,
  PLAN_EXPIRED: 402,
};

export const _getError = (error: any): string => {
  let message: string = error;
  if (error instanceof Error || error instanceof TypeError) {
    message = error.message;
  } else if (
    ["SequelizeDatabaseError", "SequelizeUniqueConstraintError"].includes(
      error.name
    )
  ) {
    message = error.original.sqlMessage;
  } else if (error.name === "SequelizeCustomError") {
    message = error.errors[0].message;
  } else if (error.name === "SequelizeValidationError") {
    message = error.errors[0].message;
  } else if (error.ret_msg) {
    message = error.ret_msg;
  }
  return message;
};

export enum SortOrder {
  ASC = "ASC",
  DESC = "DESC",
}

export const createSearchCondition = <T>(
  search: string,
  searchFields: any,
  isUser: boolean = false,
  optiontional: string = ""
): { [key: string]: any } => {
  const searchLower = `%${search.toLowerCase()}%`;
  const baseConditions = searchFields.map((field) => ({
    [field]: { [Op.iLike]: searchLower },
  }));

  if (isUser) {
    const fullNameCondition = Sequelize.where(
      Sequelize.fn(
        "concat",
        Sequelize.col(`user.first_name`),
        " ",
        Sequelize.col(`user.last_name`)
      ),
      {
        [Op.iLike]: searchLower,
      }
    );

    const uniqueIdentifierCondition = Sequelize.where(
      Sequelize.col("user.unique_identifier"),
      {
        [Op.iLike]: searchLower,
      }
    );

    return {
      [Op.or]: [
        ...baseConditions,
        fullNameCondition,
        uniqueIdentifierCondition,
      ],
    };
  } else if (optiontional) {
    const fullNameCondition = Sequelize.where(
      Sequelize.fn(
        "concat",
        Sequelize.col(`first_name`),
        " ",
        Sequelize.col(`last_name`)
      ),
      {
        [Op.iLike]: searchLower,
      }
    );

    const uniqueIdentifierCondition = Sequelize.where(
      Sequelize.col("unique_identifier"),
      {
        [Op.iLike]: searchLower,
      }
    );

    return {
      [Op.or]: [
        ...baseConditions,
        fullNameCondition,
        uniqueIdentifierCondition,
      ],
    };
  } else {
    return {
      [Op.or]: [...baseConditions],
    };
  }
};

export const getFEUrl = (req) => {
  const referer = req.get("referer");
  if (!referer) return process.env.FRONTED_BASE_URL;

  const refererOrigin = new URL(referer).origin;

  let finalURL;

  if (refererOrigin === new URL(process.env.PRODUCTION_BASE_URL).origin) {
    finalURL = process.env.PRODUCTION_BASE_URL;
  } else if (refererOrigin === new URL(process.env.FRONTED_BASE_URL).origin) {
    finalURL = process.env.FRONTED_BASE_URL;
  } else {
    finalURL = process.env.FRONTED_BASE_URL;
  }

  return finalURL;
};

export const getClient = async (req: any) => {
  let clientId;
  const findClient = await models.Users.findOne({
    attributes: ["id", "clientId"],
    where: {
      organizationId: req.user.organizationId,
      deletedAt: null,
      userType: USERTYPES.CLIENT_ADMIN,
    },
  });
  clientId = +findClient.id;

  return clientId;
};

export const isAccessibleRoute = async (user: any, projectId: any) => {
  try {
    const project = await models.Projects.findOne({
      where: {
        id: projectId,
        deletedAt: null,
      },
    });

    if (!project) {
      throw new Error("Project not found");
    }

    let userIds = [];

    if (user.userType === USERTYPES.SUPER_ADMIN) {
      return true;
    } else if (
      user.userType === USERTYPES.CLIENT_ADMIN ||
      user.userType === USERTYPES.ADMIN
    ) {
      let clientId;
      if (user.userType === USERTYPES.CLIENT_ADMIN) {
        clientId = user.id.toString();
        userIds.push(+user.id);
      } else if (user.userType === USERTYPES.ADMIN) {
        const loggedInUser = await models.Users.findByPk(+user.id, {});
        clientId = loggedInUser.clientId.toString();
        userIds.push(+clientId);
      }

      const allUsers = await models.Users.findAll({
        where: {
          clientId: clientId,
          deletedAt: null,
        },
        attributes: ["id"],
      });

      const allUserIds = allUsers.map((u) => u.id);
      userIds = [...userIds, ...allUserIds];

      const accessibleProject = await models.Projects.findOne({
        where: {
          id: projectId,
          deletedAt: null,
          createdBy: { [Op.in]: userIds },
        },
      });

      return !!accessibleProject;
    } else if (user.userType === USERTYPES.QA) {
      const hasAccess = project.assignUser.includes(+user.id);
      return hasAccess;
    }

    return false;
  } catch (error) {
    console.error("Error in isAccessibleRoute:", error);
  }
};
