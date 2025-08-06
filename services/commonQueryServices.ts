import { Op } from "sequelize";
import { _statuscode, USERTYPES } from "./../utils/constant";
import models from "../models";
import { handleError } from "./../utils/responseHandler";
import { UserModel } from "./../interfaces/users";
import { Response } from "express";
import { NotificationRequest } from "interfaces/notifications";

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
      console.log(userId, "/", users.clientId);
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
  };
};

export const findCollectionEnvironment = async (
  projectId: number,
  name: string,
  excludeId?: number
): Promise<any> => {
  const where: any = {
    project_id: projectId,
    name,
    deleted_at: null,
  };
  if (excludeId) {
    where.id = { [Op.ne]: excludeId };
  }
  return await models.CollectionEnvironment.findOne({ where });
};

export const checkEnvironmentDuplicate = async (
  projectId: number,
  name: string,
  excludeId?: number,
  action: string = "Check Duplicate",
  res?: Response // Explicitly type as express.Response
) => {
  const where: any = { project_id: projectId, name, deleted_at: null };
  if (excludeId) where.id = { [Op.ne]: excludeId };

  const existing = await models.CollectionEnvironment.findOne({ where });
  if (existing && res) {
    return handleError(
      res,
      "Collection environment with the same name already exists",
      {},
      {},
      _statuscode.BAD_REQUEST,
      action
    );
  }
  return existing;
};

export const checkProjectPermission = async (
  projectId: number,
  user: UserModel,
  action: string,
  res: Response
) => {
  let where: any = { id: projectId, deletedAt: null };
  if (user.userType === USERTYPES.QA) {
    where.assignUser = { [Op.contains]: [user.id] };
  } else if (user.userType === USERTYPES.CLIENT_ADMIN) {
    where.createdBy = user.id;
  } // SUPER_ADMIN has no restrictions

  const project = await models.Projects.findOne({ where });
  if (!project) {
    return handleError(
      res,
      "Project not found or unauthorized",
      {},
      {},
      _statuscode.SUCCESS,
      "Delete Project"
    );
  }
  return project;
};

export const createNotification = async (obj: NotificationRequest) => {
  await models.Notification.create({
    fromUserId: obj.fromUserId,
    toUserId: obj.toUserId,
    notificationType: obj.notificationType,
    defectId: obj.defectId,
    notificationMessage: obj.notificationMessage,
  });
  return true;
};
