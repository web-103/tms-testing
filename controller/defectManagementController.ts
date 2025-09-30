import { Request, Response } from "express";
import models from "../models";
import { handleSuccess, handleError } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  generateOrderBy,
  getClient,
  getFEUrl,
  isAccessibleRoute,
  SortOrder,
} from "../utils/helper";
import { getPagination, getPaginationData } from "../utils/pagination";
import {
  CONSTANT,
  NOTIFICATION_TYPE,
  PROJECT,
  SOCKET_NAMESPACE,
  USER,
  USERTYPES,
} from "../utils/constant";
import { ErrorResponse } from "../types/auth";
import {
  CreateDefectRequest,
  UpdateDefectRequest,
  ListDefectQuery,
} from "../types/defectManagement";
import {
  CreateDefectResponse,
  GetDefectByIdResponse,
  UpdateDefectResponse,
  DeleteDefectResponse,
  ListDefectsResponse,
} from "../interfaces/defectManagement";
import { sendEmail } from "../services/emailService";
import { mails, mailsSubject } from "../services/emailTemplate";
import { Sequelize } from "sequelize";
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
  res: Response<CreateDefectResponse | ErrorResponse>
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

export const listAllDefects = async (
  req: Request<{}, {}, {}, ListDefectQuery>,
  res: Response<ListDefectsResponse | ErrorResponse>
) => {
  try {
    const {
      page,
      size,
      status,
      severity,
      search,
      sortby,
      sortorder,
      projectId,
      startDate,
      endDate,
    } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    let whereCondition: any = { deletedAt: null };

    if (startDate || endDate) {
      whereCondition.createdAt = {};
      if (startDate) {
        whereCondition.createdAt[Op.gte] = new Date(startDate);
      }
      if (endDate) {
        whereCondition.createdAt[Op.lte] = new Date(endDate);
      }
    }

    if (projectId) {
      whereCondition.projectId = projectId;
    }

    if (status) whereCondition.status = status;
    if (severity) whereCondition.severity = severity;

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "title",
        "description",
      ]);
      whereCondition = { ...whereCondition, ...searchValue };
    }

    const sortByString: string | null =
      typeof sortby === "string" ? sortby : null;
    const sortOrderString: SortOrder | null =
      typeof sortorder === "string" &&
      (sortorder === SortOrder.ASC || sortorder === SortOrder.DESC)
        ? (sortorder as SortOrder)
        : null;

    let orderby: any;

    if (
      sortByString === "title" ||
      sortByString === "status" ||
      sortByString === "severity"
    ) {
      orderby = [[sortByString, sortOrderString || SortOrder.DESC]];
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

    const defects = await models.DefectManagement.findAndCountAll({
      where: whereCondition,
      attributes: { exclude: ["deletedAt", "updatedAt"] },
      limit,
      offset,
      order: orderby,
      distinct: true,
      include: [
        {
          model: models.Users,
          as: "assignee",
          attributes: [
            "id",
            "first_name",
            "last_name",
            "unique_identifier",
            "email",
          ],
        },
      ],
    });

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_FETCH_SUCCESS,
      getPaginationData({ ...defects }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List Defects"
    );
  } catch (error) {
    console.error("List Defects Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List Defects"
    );
  }
};

export const getDefectById = async (
  req: Request<{ id: string }>,
  res: Response<GetDefectByIdResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const projectId = req.query.projectId;
    let whereCondition: any = { id, deletedAt: null };

    if (projectId) {
      whereCondition.projectId = projectId;
    }

    const defect = await models.DefectManagement.findOne({
      where: { id, deletedAt: null, ...whereCondition },
      attributes: { exclude: ["deletedAt", "updatedAt"] },
      include: [
        {
          model: models.Users,
          as: "assignee",
          attributes: [
            "id",
            "first_name",
            "last_name",
            "unique_identifier",
            "email",
          ],
        },
        {
          model: models.Users,
          as: "reporter",
          attributes: [
            "id",
            "first_name",
            "last_name",
            "unique_identifier",
            "email",
          ],
        },
        {
          model: models.TestCase,
          as: "testCase",
          attributes: ["id", "title", "description", "testCaseIdentifier"],
          include: [
            {
              model: models.Modules,
              as: "modules",
              where: { deletedAt: null },
              attributes: ["id", "name", "description"],
            },
          ],
        },
      ],
    });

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

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_FETCH_BY_ID_SUCCESS,
      defect,
      {},
      _statuscode.SUCCESS,
      "Get Defect"
    );
  } catch (error) {
    console.error("Get Defect Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get Defect"
    );
  }
};

function mapCountsToObject(
  counts: { [key: string]: any }[],
  allKeys: string[],
  keyName: string
) {
  const result: Record<string, number> = {};
  allKeys.forEach((key) => {
    result[key] = 0;
  });

  counts.forEach((item) => {
    result[item[keyName]] = parseInt(item.count, 10);
  });

  return result;
}

export const getDashboardDetails = async (
  req: Request<{ projectId: string }>,
  res: Response<GetDefectByIdResponse | ErrorResponse>
) => {
  try {
    const { startDate, endDate } = req.query;

    const createdAtFilter: any = {};

    if (startDate) {
      createdAtFilter[Op.gte] = new Date(startDate as string);
    }
    if (endDate) {
      createdAtFilter[Op.lte] = new Date(endDate as string);
    }

    const { projectId } = req.params;

    const isAccess = await isAccessibleRoute(req.user, projectId);

    if (!isAccess) {
      return handleError(
        res,
        USER.USER_NOT_HAVE_ACCESS_PROJECT,
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Get Dashboard Project Counts"
      );
    }

    const baseWhere = {
      deletedAt: null,
      projectId: +projectId,
      ...(startDate || endDate ? { createdAt: createdAtFilter } : {}),
    };

    const [statusRaw, priorityRaw, severityRaw, assign] = await Promise.all([
      models.DefectManagement.findAll({
        attributes: [
          "status",
          [Sequelize.fn("COUNT", Sequelize.col("status")), "count"],
        ],
        where: baseWhere,
        group: ["status"],
        raw: true,
      }),
      models.DefectManagement.findAll({
        attributes: [
          "priority",
          [Sequelize.fn("COUNT", Sequelize.col("priority")), "count"],
        ],
        where: baseWhere,
        group: ["priority"],
        raw: true,
      }),
      models.DefectManagement.findAll({
        attributes: [
          "severity",
          [Sequelize.fn("COUNT", Sequelize.col("severity")), "count"],
        ],
        where: baseWhere,
        group: ["severity"],
        raw: true,
      }),
      models.DefectManagement.findAll({
        attributes: [
          "assignee_id",
          [
            Sequelize.fn("COUNT", Sequelize.col("DefectmangementModel.id")),
            "count",
          ],
        ],
        where: baseWhere,
        group: [
          "assignee_id",
          "assignee.id",
          "assignee.first_name",
          "assignee.last_name",
        ],
        include: [
          {
            model: models.Users,
            as: "assignee",
            attributes: ["id", "firstName", "lastName"],
          },
        ],
        raw: true,
      }),
    ]);

    const statusCounts = mapCountsToObject(
      statusRaw,
      ["New", "In-progress", "Retest", "Closed", "Fixed"],
      "status"
    );
    const priorityCounts = mapCountsToObject(
      priorityRaw,
      ["High", "Medium", "Low"],
      "priority"
    );
    const severityCounts = mapCountsToObject(
      severityRaw,
      ["Critical", "Major", "Minor"],
      "severity"
    );

    const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);

    const assignInPercentage = assign.map((row) => {
      const fullName = row["assignee.firstName"]
        ? `${row["assignee.firstName"]} ${row["assignee.lastName"]}`.trim()
        : "Unassigned";
      return {
        name: fullName,
        percentage: Math.round((row.count / total) * 100),
      };
    });

    // Step 4: Sort by workload
    assignInPercentage.sort((a, b) => b.percentage - a.percentage);

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_FETCH_BY_ID_SUCCESS,
      {
        total,
        statusCounts,
        priorityCounts,
        severityCounts,
        assignInPercentage,
      },
      {},
      _statuscode.SUCCESS,
      "Get Defect Dashboard"
    );
  } catch (error) {
    console.error("Get Defect Dashboard Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Get Defect Dashboard"
    );
  }
};

export const updateDefect = async (
  req: Request<{ id: string }, {}, UpdateDefectRequest>,
  res: Response<UpdateDefectResponse | ErrorResponse>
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
      await createNotification({
        fromUserId: +req.user.id,
        toUserId,
        notificationType: NOTIFICATION_TYPE.DEFECT,
        defectId: defect.id,
        notificationMessage: message,
      });

      if (socketId) {
        const unreadCount = await models.Notification.count({
          where: {
            toUserId,
            isRead: false,
            deletedAt: null,
          },
        });

        ioNs.to(socketId).emit("defect", {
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

export const deleteDefect = async (
  req: Request<{ id: string }>,
  res: Response<DeleteDefectResponse | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const [affected, [softDeleted]] = await models.DefectManagement.update(
      { deletedAt: new Date() },
      {
        where: { id, deletedAt: null },
        returning: true,
      }
    );

    if (!affected) {
      return handleError(
        res,
        CONSTANT.DEFECT.DEFECT_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Defect"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_DELETE_SUCCESS,
      { id: softDeleted.id },
      {},
      _statuscode.SUCCESS,
      "Delete Defect"
    );
  } catch (error) {
    console.error("Delete Defect Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "Delete Defect"
    );
  }
};

export const listDefectPriority = async (req: Request, res: Response) => {
  try {
    const priorities = await models.DefectPriority.findAll({
      where: { deletedAt: null },
      attributes: ["id", "name", "slug"],
      order: [["id", "ASC"]],
    });

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_PRIORITY_SUCCESS,
      priorities,
      {},
      _statuscode.SUCCESS,
      "List Defect Priority"
    );
  } catch (error) {
    console.error("List Defect Priority Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List Defect Priority"
    );
  }
};

export const listDefectStatus = async (req: Request, res: Response) => {
  try {
    const statuses = await models.DefectStatus.findAll({
      where: { deletedAt: null },
      attributes: ["id", "name", "slug"],
      order: [["id", "ASC"]],
    });

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_STATUS_SUCCESS,
      statuses,
      {},
      _statuscode.SUCCESS,
      "List Defect Status"
    );
  } catch (error) {
    console.error("List Defect Status Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List Defect Status"
    );
  }
};

export const listDefectSeverity = async (req: Request, res: Response) => {
  try {
    const severities = await models.DefectSeverity.findAll({
      where: { deletedAt: null },
      attributes: ["id", "name", "slug"],
      order: [["id", "ASC"]],
    });

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_SEVERITY_SUCCESS,
      severities,
      {},
      _statuscode.SUCCESS,
      "List Defect Severity"
    );
  } catch (error) {
    console.error("List Defect Severity Error:", error);
    return handleError(
      res,
      _getError(error),
      {},
      {},
      _statuscode.SERVER_ERROR,
      "List Defect Severity"
    );
  }
};

export const generateDefectReport = async (
  req: Request<{ projectId: string }>,
  res: Response
) => {
  try {
    const { projectId } = req.params;
    let { startDate, endDate } = req.query;

    if (!startDate) {
      const firstDefect = await models.DefectManagement.findOne({
        where: { deletedAt: null, projectId: +projectId },
        attributes: ["createdAt"],
        order: [["createdAt", "ASC"]],
      });
      startDate = firstDefect ? firstDefect.createdAt.toISOString() : null;
    }

    if (!endDate) {
      endDate = new Date().toISOString();
    }

    const createdAtFilter: any = {};
    if (startDate) createdAtFilter[Op.gte] = new Date(startDate as string);
    if (endDate) createdAtFilter[Op.lte] = new Date(endDate as string);

    const baseWhere = {
      deletedAt: null,
      projectId: +projectId,
      ...(startDate || endDate ? { createdAt: createdAtFilter } : {}),
    };

    const defect = await models.DefectManagement.findOne({
      where: { ...baseWhere },
      include: [
        {
          model: models.Projects,
          as: "project",
          attributes: ["id", "name"],
        },
      ],
    });

    const totalLogged = await models.DefectManagement.count({
      where: baseWhere,
    });

    const totalOpen = await models.DefectManagement.count({
      where: {
        ...baseWhere,
        status: { [Op.in]: ["New", "In-progress", "Retest", "Fixed"] },
      },
    });

    const totalClosed = await models.DefectManagement.count({
      where: {
        ...baseWhere,
        status: { [Op.in]: ["Closed", "Rejected"] },
      },
    });

    const defectsTrend = await models.DefectManagement.findAll({
      attributes: [
        [Sequelize.fn("DATE", Sequelize.col("created_at")), "date"],
        "status",
        [Sequelize.fn("COUNT", Sequelize.col("id")), "count"],
      ],
      where: baseWhere,
      group: [Sequelize.fn("DATE", Sequelize.col("created_at")), "status"],
      order: [[Sequelize.fn("DATE", Sequelize.col("created_at")), "ASC"]],
      raw: true,
    });

    const OPEN_STATUSES = ["New", "In-progress", "Retest", "Fixed"];
    const CLOSED_STATUSES = ["Closed", "Rejected"];

    const trendByDate = _(defectsTrend)
      .groupBy("date")
      .map((rows, date) => ({
        date,
        open: _.sumBy(rows, (r) =>
          OPEN_STATUSES.includes(r.status) ? Number(r.count) : 0
        ),
        closed: _.sumBy(rows, (r) =>
          CLOSED_STATUSES.includes(r.status) ? Number(r.count) : 0
        ),
      }))
      .sortBy("date")
      .value();

    const reopenedDefects = await models.DefectManagement.count({
      where: { ...baseWhere, isReopened: true },
    });

    const reopenRate =
      totalLogged > 0
        ? Number(((reopenedDefects / totalLogged) * 100).toFixed(2))
        : 0;

    // ---- Group by Status ----
    const defectsByStatus = await models.DefectManagement.findAll({
      attributes: [
        "status",
        [Sequelize.fn("COUNT", Sequelize.col("status")), "count"],
      ],
      where: baseWhere,
      group: ["status"],
      raw: true,
    });

    const defectsBySeverity = await models.DefectManagement.findAll({
      attributes: [
        "severity",
        [Sequelize.fn("COUNT", Sequelize.col("severity")), "count"],
      ],
      where: baseWhere,
      group: ["severity"],
      raw: true,
    });

    const defectsByModule = await models.DefectManagement.findAll({
      attributes: [
        [Sequelize.col("testCase->modules.id"), "moduleId"],
        [Sequelize.col("testCase->modules.name"), "moduleName"],
        "severity",
        [
          Sequelize.fn("COUNT", Sequelize.col("DefectmangementModel.id")),
          "defectCount",
        ],
      ],
      where: baseWhere,
      include: [
        {
          model: models.TestCase,
          as: "testCase",
          attributes: [],
          include: [
            {
              model: models.Modules,
              as: "modules",
              attributes: [],
              where: { deletedAt: null },
            },
          ],
        },
      ],
      group: [
        "testCase->modules.id",
        "testCase->modules.name",
        "DefectmangementModel.severity",
      ],
      raw: true,
    });

    const grouped = _.chain(defectsByModule)
      .groupBy("moduleId")
      .map((rows, moduleId) => {
        const moduleName = rows[0].moduleName || "Not Linked";
        return {
          moduleId,
          moduleName,
          critical:
            rows.find((r) => r.severity === "Critical")?.defectCount || 0,
          major: rows.find((r) => r.severity === "Major")?.defectCount || 0,
          minor: rows.find((r) => r.severity === "Minor")?.defectCount || 0,
          total: _.sumBy(rows, (r) => Number(r.defectCount)),
        };
      })
      .value();

    const topCriticals = await models.DefectManagement.findAll({
      where: {
        ...baseWhere,
        severity: "Critical",
        status: { [Op.notIn]: ["Closed", "Rejected"] },
      },
      attributes: ["id", "title", "status", "createdAt"],
      include: [
        {
          model: models.Users,
          as: "assignee",
          attributes: ["id", "firstName", "lastName"],
        },
      ],
      order: [["createdAt", "DESC"]],
      limit: 5,
    });

    const existingUser = await models.Users.findOne({
      where: {
        id: req.user.id,
        deletedAt: null,
      },
    });

    const report = {
      header: {
        project: defect?.project?.name || "",
        period: { startDate, endDate },
        generatedOn: new Date(),
        generatedBy: `${existingUser.firstName} ${existingUser.lastName}`,
      },
      overview: {
        totalLogged,
        totalOpen,
        totalClosed,
        reopenedDefects,
        reopenRate,
      },
      byStatus: defectsByStatus,
      bySeverity: defectsBySeverity,
      byModule: grouped,
      topCriticalDefects: topCriticals.map((d: any) => ({
        id: d.id,
        title: d.title,
        assignee: d.assignee
          ? `${d.assignee.firstName} ${d.assignee.lastName}`
          : "Unassigned",
        status: d.status,
        reportedDate: d.createdAt,
      })),
      trend: trendByDate,
    };

    return handleSuccess(
      res,
      CONSTANT.DEFECT.DEFECT_SUMMARY_REPORT_SUCCESS,
      report,
      {},
      200,
      "Generate Report"
    );
  } catch (error) {
    console.error("Generate Defect Report Error:", error);
    return handleError(res, _getError(error), {}, {}, 500, "Generate Report");
  }
};
