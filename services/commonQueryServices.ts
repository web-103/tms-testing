import { Op } from "sequelize";
import { USERTYPES } from "./../utils/constant";
import models from "../models";

export const findCollection = async (projectId, name, userId) => {
  return await models.Collections.findOne({
    where: {
      name,
      createdBy: userId,
      projectId: +projectId,
      deletedAt: null,
    },
  });
};

export const findProject = async (projectId, userId) => {
  return await models.Projects.findOne({
    where: {
      id: +projectId,
      createdBy: userId,
      deletedAt: null,
    },
  });
};

export const allowAccess = async (
  projectId,
  userType,
  userId,
  whereCondition
) => {
  if (
    userType === USERTYPES.SUPER_ADMIN ||
    userType === USERTYPES.CLIENT_ADMIN
  ) {
    whereCondition.createdBy = userId;
  } else if (userType === USERTYPES.QA) {
    const users = await models.Users.findOne({
      where: {
        id: userId,
      },
      attributes: ["clientId", "userType"],
    });
    if (users && users.userType === USERTYPES.SUPER_ADMIN) {
      console.log(userId, "/", users.clientId, "super");
    } else if (users && users.userType === USERTYPES.CLIENT_ADMIN) {
      console.log(userId, "/", users.clientId,);
    } else {
      whereCondition.assignUser = {
        [Op.contains]: [userId],
      };
    }
  }
  return whereCondition;
};

export const commonProjectQuery = async (userId) => {
  return {
    [Op.or]: [
      { createdBy: userId },
      {
        assignUser: {
          [Op.contains]: [userId],
        },
      },
    ],
  }
};


