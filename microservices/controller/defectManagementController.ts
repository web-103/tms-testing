import { Request, Response } from "express";
import models from "../models";
import { handleSuccess, handleError } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  getClient,
  getFEUrl,
} from "../utils/helper";
import {
  CONSTANT,
  NOTIFICATION_TYPE,
  PROJECT,
  SOCKET_NAMESPACE,
  USERTYPES,
} from "../utils/constant";
import {
  CreateDefectRequest,
  UpdateDefectRequest
} from "../types/defectManagement";
import {
  CreateDefectResponse,
  UpdateDefectResponse,
} from "../interfaces/defectManagement";
import { sendEmail } from "../services/emailService";
import { mails, mailsSubject } from "../services/emailTemplate";
import { createNotification } from "../services/commonQueryServices";
import { NotificationRequest } from "../interfaces/notifications";
import { handleHistoryAttachments } from "./apitestExecute";
import { Op } from "sequelize";
import { attachFileJiraTicket, createJiraTicket } from "./../utils/jiraApi";
import _ from "lodash";

export const validateAddDefectLimit = async (
  clientId: number,
  req: any,
  res: Response
) => {
  if (req.user.userType === USERTYPES.SUPER_ADMIN) {
    return { exceeded: false };
  }

  let userIds: number[] = [clientId];

  const allUsers = await models.Users.findAll({
    where: {
      clientId: clientId.toString(),
      deletedAt: null,
    },
    attributes: ["id"],
  });

  const allUserIds = allUsers.map((u) => u.id);
  userIds = [...userIds, ...allUserIds];

  if (req.user.userType === USERTYPES.ADMIN) {
    clientId = await getClient(req);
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
  const defectLimit = accessModules?.Defect ?? 0;

  const checkDefectCount = await models.DefectManagement.count({
    where: {
      deletedAt: null,
      reportedBy: { [Op.in]: userIds },
    },
  });

  if (checkDefectCount >= defectLimit && defectLimit !== "unlimited") {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${defectLimit} defects. Please upgrade your plan to add more defects.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create Defect"
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

export const createDefect = async (
  req: Request<{}, {}, CreateDefectRequest>,
  res: Response<CreateDefectResponse>
) => {
  const feUrl = getFEUrl(req);

  if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
    const { exceeded } = await validateAddDefectLimit(+req.user.id, req, res);
    if (exceeded) return;
  } else if (
    req.user.userType === USERTYPES.QA ||
    req.user.userType === USERTYPES.ADMIN
  ) {
    const loggedInUser = await models.Users.findByPk(+req.user.id, {});
    const { exceeded } = await validateAddDefectLimit(
      +loggedInUser.clientId,
      req,
      res
    );
    if (exceeded) return;
  }

  const ioRoot = req.app.locals.io;
  const ioNs = ioRoot.of(SOCKET_NAMESPACE);
  try {
    const {
      title,
      status,
      description,
      severity,
      priority,
      projectId,
      assignUser,
      environment,
      testCaseId,
    } = req.body;

    const files = req.files?.attachments;

    const attachmentUrls = await handleHistoryAttachments(files);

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
        "Create Defect"
      );
    }

    let assignedUser;
    if (assignUser) {
      assignedUser = await models.Users.findOne({
        where: {
          id: assignUser,
          deletedAt: null,
        },
      });

      if (!assignedUser) {
        return handleError(
          res,
          CONSTANT.USER.USER_NOT_FOUND,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          "Create Defect"
        );
      }
    }

    const reportedByUser = await models.Users.findOne({
      where: {
        id: +req.user.id,
        deletedAt: null,
      },
    });

    const initials = project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    let paddedInitials = initials;
    if (paddedInitials.length < 3) {
      const nameNoSpaces = project.name.replace(/\s+/g, "").toUpperCase();
      paddedInitials = (
        paddedInitials + nameNoSpaces.slice(initials.length)
      ).slice(0, 3);
    }

    const lastDefect = await models.DefectManagement.findOne({
      where: { projectId, deletedAt: null },
      order: [["createdAt", "DESC"]],
      attributes: ["defectIdentifier"],
    });

    let finalDefectIdentifier: string;
    if (!lastDefect || !lastDefect.defectIdentifier) {
      finalDefectIdentifier = `DEF-${paddedInitials}-001`;
    } else {
      const parts = lastDefect.defectIdentifier.split("-");
      const lastNumber = parseInt(parts[parts.length - 1], 10) || 0;
      const nextNumber = lastNumber + 1;
      const paddedNumber = String(nextNumber).padStart(3, "0");
      finalDefectIdentifier = `DEF-${paddedInitials}-${paddedNumber}`;
    }

    const maxIndexingObj = await models.DefectManagement.findOne({
      where: {
        projectId,
        status,
        deletedAt: null,
      },
      order: [["indexing", "DESC"]],
      attributes: ["indexing"],
    });

    const newIndexing = +(maxIndexingObj?.indexing ?? 0) + 1;

    let body: CreateDefectRequest = {
      title,
      status,
      description,
      severity,
      priority,
      projectId,
      assignUser,
      reportedBy: +req.user.id,
      defectIdentifier: finalDefectIdentifier,
      environment,
      attachments: attachmentUrls,
      indexing: newIndexing,
    };

    if (testCaseId) {
      body.testCaseId = testCaseId;
    }

    const defect = await models.DefectManagement.create(body);

    const jiraConfig = await models.JiraIntegration.findOne({
      where: { deletedAt: null, projectId },
    });
    try {
      const response: any = await createJiraTicket(jiraConfig, {
        title,
        status,
        description,
        severity,
        priority,
        projectId,
        assignUser,
        reportedBy: +req.user.id,
        defectIdentifier: finalDefectIdentifier,
        environment,
        attachments: attachmentUrls,
        indexing: newIndexing,
      });
      if (attachmentUrls.length > 0) {
        for (const url of attachmentUrls) {
          const imageUrl = `${process.env.AWS_S3_URL}profile/${url}`;
          await attachFileJiraTicket(jiraConfig, imageUrl, response.data.key);
        }
      }
    } catch (error: any) {
      console.error(
        "❌ Error creating Jira ticket:",
        error.response?.data || error
      );
    }
    if (assignUser) {
      const encodedId = defect.projectId && btoa(String(defect.projectId));
      const defectLink = `${feUrl}/${encodedId}/defect-listing`;

      sendEmail(
        mails.DEFECT_ASSIGNMENT_MAIL,
        {
          firstname: assignedUser.firstName,
          defectTitle: title,
          defectIdentifier: finalDefectIdentifier,
          defectStatus: defect.status,
          projectName: project.name,
          email: assignedUser.email,
          assignedBy: `${reportedByUser.firstName} ${reportedByUser.lastName}`,
          defectLink: defectLink,
        },
        mailsSubject.DEFECT_ASSIGNMENT_MAIL
      );

      const message = `Defect ${defect.defectIdentifier} has been assigned to ${assignedUser.firstName} by ${reportedByUser.firstName} ${reportedByUser.lastName}.`;

      const notificationData: NotificationRequest = {
        fromUserId: +req.user.id,
        toUserId: assignedUser.id,
        notificationType: NOTIFICATION_TYPE.DEFECT,
        defectId: defect.id,
        notificationMessage: message,
      };

      await createNotification(notificationData);

      if (assignedUser.socketId) {
        const unreadCount = await models.Notification.count({
          where: {
            toUserId: +assignedUser.id,
            isRead: false,
            deletedAt: null,
          },
        });

        ioNs.to(assignedUser.socketId).emit("defect", {
          data: {
            eventType: "defect_changed",
            message: message,
            count: unreadCount,
          },
        });
      }
    }

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_CREATION_SUCCESS,
      defect,
      {},
      _statuscode.CREATED,
      "Create Defect"
    );
  } catch (error) {
    console.error("Create Defect Error:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Defect"
    );
  }
};


export const updateDefect = async (
  req: Request<{ id: string }, {}, UpdateDefectRequest>,
  res: Response<UpdateDefectResponse>
) => {
  const ioRoot = req.app.locals.io;
  const ioNs = ioRoot.of(SOCKET_NAMESPACE);

  const feUrl = getFEUrl(req);

  try {
    const { id } = req.params;
    const body = req.body;

    if (!req.body.assignUser) {
      req.body.assignUser = null;
    }

    const defect = await models.DefectManagement.findOne({
      where: { id, deletedAt: null },
      include: [
        {
          model: models.Projects,
          as: "project",
          attributes: ["id", "name"],
        },
        {
          model: models.Users,
          as: "assignee",
          attributes: ["id", "firstName", "lastName", "email", "socketId"],
        },
        {
          model: models.Users,
          as: "reporter",
          attributes: ["id", "firstName", "lastName", "email", "socketId"],
        },
      ],
    });
    console.log("🚀 ~ updateDefect ~ defect:", defect)

    if (!defect) {
      return handleError(
        res,
        CONSTANT.DEFECT.DEFECT_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Get Defect"
      );
    }

    const loggedInUser = await models.Users.findOne({
      where: { id: +req.user.id, deletedAt: null },
    });

    const sendNotification = async (
      toUserId: number,
      socketId: string | null,
      message: string
    ) => {
      console.log("🚀 ~ sendNotification ~ message:", message)
      console.log("🚀 ~ sendNotification ~ socketId:", socketId)
      console.log("🚀 ~ sendNotification ~ toUserId:", toUserId)
      await createNotification({
        fromUserId: +req.user.id,
        toUserId,
        notificationType: NOTIFICATION_TYPE.DEFECT,
        defectId: defect.id,
        notificationMessage: message,
      });
      console.log("socketId", socketId);
      if (socketId) {
        const unreadCount = await models.Notification.count({
          where: {
            toUserId,
            isRead: false,
            deletedAt: null,
          },
        });
        console.log("socketId", socketId);
        ioNs.emit("defect", {
          data: {
            eventType: "defect_changed",
            message,
            count: unreadCount,
          },
        });
      }
    };

    let assignedUser;
    if (body.assignUser && +defect.assignUser !== +body.assignUser) {
      assignedUser = await models.Users.findOne({
        where: { id: +body.assignUser, deletedAt: null },
      });

      if (!assignedUser) {
        return handleError(
          res,
          CONSTANT.USER.USER_NOT_FOUND,
          body,
          {},
          _statuscode.BAD_REQUEST,
          "Create Defect"
        );
      }

      const encodedId = defect.projectId && btoa(String(defect.projectId));
      const defectLink = `${feUrl}/${encodedId}/defect-listing`;

      sendEmail(
        mails.DEFECT_ASSIGNMENT_MAIL,
        {
          firstname: assignedUser.firstName,
          defectTitle: defect.title,
          defectIdentifier: defect.defectIdentifier,
          defectStatus: defect.status,
          projectName: defect.project.name,
          email: assignedUser.email,
          assignedBy: `${defect.reporter.firstName} ${defect.reporter.lastName}`,
          defectLink: defectLink,
        },
        mailsSubject.DEFECT_ASSIGNMENT_MAIL
      );

      const message = `Defect ${defect.defectIdentifier} has been assigned to ${assignedUser.firstName} ${assignedUser.lastName} by ${loggedInUser.firstName} ${loggedInUser.lastName}.`;
      console.log("🚀 ~ updateDefect ~ message:", message)

      await sendNotification(assignedUser.id, assignedUser.socketId, message);
    }

    const statusChanged = body.status && defect.status !== body.status;

    if (+req.user.id === +defect.assignUser && statusChanged) {
      const encodedId = defect.projectId && btoa(String(defect.projectId));
      const defectLink = `${feUrl}/${encodedId}/defect-listing`;

      sendEmail(
        mails.DEFECT_STATUS_CHANGE_MAIL,
        {
          firstname: defect.reporter.firstName,
          defectTitle: defect.title,
          defectIdentifier: defect.defectIdentifier,
          defectStatus: body.status,
          projectName: defect.project.name,
          email: defect.reporter.email,
          assignedBy: `${loggedInUser.firstName} ${loggedInUser.lastName}`,
          defectLink: defectLink,
        },
        mailsSubject.DEFECT_STATUS_CHANGE
      );

      const message = `Defect ${defect.defectIdentifier} status has been updated from ${defect.status} to ${body.status} by ${loggedInUser.firstName} ${loggedInUser.lastName}.`;
      await sendNotification(
        defect.reporter.id,
        defect.reporter.socketId,
        message
      );
    } else if (
      +req.user.id === +defect.reportedBy &&
      statusChanged &&
      defect.assignee
    ) {
      const message = `Defect ${defect.defectIdentifier} status has been updated from ${defect.status} to ${body.status} by ${loggedInUser.firstName} ${loggedInUser.lastName}.`;

      const targetUserId = assignedUser?.id || defect.assignee.id;
      const socketId = assignedUser?.socketId || defect.assignee.socketId;
      const email = assignedUser?.email || defect.assignee.email;
      const firstname = assignedUser?.firstName || defect.assignee.firstName;
      const encodedId = defect.projectId && btoa(String(defect.projectId));
      const defectLink = `${feUrl}/${encodedId}/defect-listing`;

      if (!assignedUser) {
        sendEmail(
          mails.DEFECT_STATUS_CHANGE_MAIL,
          {
            firstname,
            defectTitle: defect.title,
            defectIdentifier: defect.defectIdentifier,
            defectStatus: body.status,
            projectName: defect.project.name,
            email,
            assignedBy: `${defect.reporter.firstName} ${defect.reporter.lastName}`,
            defectLink: defectLink,
          },
          mailsSubject.DEFECT_STATUS_CHANGE
        );
      }

      await sendNotification(targetUserId, socketId, message);
    }

    const files = req.files?.attachments;

    const attachmentUrls = await handleHistoryAttachments(files);

    let finalAttachmentUrls = [];

    if (body.existingUrls !== undefined) {
      if (Array.isArray(body.existingUrls)) {
        finalAttachmentUrls = [...body.existingUrls];
      } else if (typeof body.existingUrls === "string") {
        finalAttachmentUrls = [body.existingUrls];
      }
    }

    finalAttachmentUrls.push(...attachmentUrls);

    if (Object.keys(body).length > 2 && !body.testCaseId) {
      body.testCaseId = null;
    }

    if (statusChanged) {
      if (
        (defect.status === "Fixed" && body.status === "New") ||
        (defect.status === "Retest" && body.status === "New")
      ) {
        body.isReopened = true;
      } else {
        body.isReopened = false;
      }
    }

    const [affected, [updated]] = await models.DefectManagement.update(
      { ...body, attachments: finalAttachmentUrls },
      {
        where: { id, deletedAt: null },
        returning: true,
      }
    );

    if (!affected) {
      return handleError(
        res,
        CONSTANT.DEFECT.DEFECT_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Defect"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_UPDATE_SUCCESS,
      updated,
      {},
      _statuscode.SUCCESS,
      "Update Defect"
    );
  } catch (error) {
    console.error("Update Defect Error:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Defect"
    );
  }
};

