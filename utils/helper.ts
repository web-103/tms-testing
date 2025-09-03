import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { col, fn, where, Op, Sequelize } from "sequelize";
import { IUser as IUserNew } from "../interfaces/users";
import { CONSTANT, USERTYPES } from "./constant";
import axios from "axios";
import PDFDocument from "pdfkit";
import FormData from "form-data";
import { TestResult } from "../types/jira";
import models from "../models/index";
import { handleErrorAPIRunner, handleSuccess } from "./responseHandler";
import { Response } from "express";
import { decrypt } from "./../config/decrypt";

import dotenv from "dotenv";
import { getLatestInvoiceLink } from "./stripe";
dotenv.config();

interface AuthData {
  [key: string]: any; // You can be more specific based on the structure of your data
}

export enum SortOrder {
  ASC = "ASC",
  DESC = "DESC",
}

export enum stringEnum {
  "qa_user" = "QAID",
  "client_admin" = "CLID",
  "project" = "PRID",
  "test_runner" = "TR",
  "admin" = "AD",
  "test_runner_execute" = "TRE",
}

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

export const generateRandomToken = (): string => {
  return randomBytes(25).toString("hex");
};

// Generate JWT token
export const _generateToken = (user: IUserNew): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      roleId: user.roleId,
      organizationId: user.organizationId,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

export const hashPassword = async (plainPassword: string): Promise<string> => {
  const saltRounds = 10; // Adjust cost factor as needed
  return await bcrypt.hash(plainPassword, saltRounds);
};

export const comparePassword = async (oldPassword, newPassword) => {
  return await bcrypt.compare(oldPassword, newPassword);
};

export const verifyPassword = async (
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> => {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch (error) {
    console.error("Error verifying password:", error);
    return false;
  }
};

export const generatePassword = (): string => {
  const length = 8;
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let retVal = "";
  for (let i = 0, n = charset.length; i < length; ++i) {
    retVal += charset.charAt(Math.floor(Math.random() * n));
  }
  return retVal;
};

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

export const sortByUser = async (sortByString, sortOrderString) => {
  let orderby = [];
  if (sortByString && sortOrderString) {
    if (sortByString === "fullName") {
      orderby = [
        [
          Sequelize.literal(`"user"."first_name" || ' ' || "user"."last_name"`),
          sortOrderString,
        ],
      ];
    } else if (sortByString === "uniqueIdentifier") {
      orderby = [
        [Sequelize.literal(`"user"."unique_identifier"`), sortOrderString],
      ];
    } else {
      orderby = [[sortByString, sortOrderString]];
    }
  }
  return orderby;
};

export const createUniqueIdentifier = async (type: string, id: number) => {
  return `${stringEnum[type]}-${id}`;
};

interface ModelAliasMap {
  user?: any;
  [key: string]: any;
}

export const generateOrderBy = async ({
  sortBy,
  sortOrder,
  userFields = [],
  specialFields = {},
  modelAliasMap = {},
  fallbackSortFn,
}: {
  sortBy: string;
  sortOrder: string;
  userFields?: string[];
  specialFields?: { [key: string]: string };
  modelAliasMap?: ModelAliasMap;
  fallbackSortFn?: (sortBy: string, sortOrder: string) => Promise<any>;
}) => {
  if (!sortBy || !sortOrder) return [];

  // Handle special Sequelize.literal fields
  if (specialFields[sortBy]) {
    return [[Sequelize.literal(specialFields[sortBy]), sortOrder]];
  }

  // Handle user fields
  if (userFields.includes(sortBy) && modelAliasMap.user) {
    return [[{ model: modelAliasMap.user, as: "user" }, sortBy, sortOrder]];
  }

  // Handle related model alias mapping
  if (modelAliasMap[sortBy]) {
    const { model, as, column = sortBy } = modelAliasMap[sortBy];
    return [[{ model, as }, column, sortOrder]];
  }

  // Fallback
  if (fallbackSortFn) {
    return await fallbackSortFn(sortBy, sortOrder);
  }

  return [[sortBy, sortOrder]];
};

export const encodeSignupData = (
  email: string,
  planType: string,
  userType?: string,
  roleId?: string
) => {
  const payload: any = { email, planType };

  if (userType) payload.userType = userType;
  if (roleId) payload.roleId = roleId;

  return Buffer.from(JSON.stringify(payload)).toString("base64");
};

export const assignOrganizationId = (
  user: { userType: string; organizationId?: string },
  target: { id: string | number; organizationId?: string }
) => {
  if (user.userType === USERTYPES.CLIENT_ADMIN) {
    target.organizationId = `ORGID-${target.id}`;
  } else {
    target.organizationId = user.organizationId;
  }
};

export const buildJiraRichBody = (
  projectName: string,
  result: TestResult,
  testRunnerName: string,
  reportUrl: string,
  email: string
) => ({
  type: "doc",
  version: 1,
  content: [
    {
      type: "paragraph",
      content: [{ text: `📦 Project: ${projectName}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [{ text: `🧪 Suite: ${testRunnerName}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [
        {
          text: `📅 Execution Date: ${new Date(
            result.createdAt
          ).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}`,
          type: "text",
        },
      ],
    },
    {
      type: "paragraph",
      content: [{ text: `👤 Executed By: ${email}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [{ text: `📊 Total: ${result.totalTestCase}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [{ text: `✅ Passed: ${result.passTestCase}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [{ text: `❌ Failed: ${result.failedTestCase}`, type: "text" }],
    },
    {
      type: "paragraph",
      content: [
        {
          text: `🚫 Blocked: ${result.blockedTestCase ?? 0}`,
          type: "text",
        },
      ],
    },
    {
      type: "paragraph",
      content: [
        { text: `🔄 Skipped: ${result.skippedTestCase ?? 0}`, type: "text" },
      ],
    },
    {
      type: "paragraph",
      content: [
        { text: `⏸️ Not Run: ${result.notRunTestCase ?? 0}`, type: "text" },
      ],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "🔗 " },
        {
          type: "text",
          text: "View Full Report",
          marks: [
            {
              type: "link",
              attrs: { href: reportUrl },
            },
          ],
        },
      ],
    },
  ],
});

export const validateJiraCredentials = async (
  jiraEmail: string,
  jiraApiToken: string,
  jiraBaseUrl: string
) => {
  const auth = Buffer.from(`${jiraEmail}:${jiraApiToken}`).toString("base64");

  try {
    const response = await axios.get(
      `${jiraBaseUrl}/rest/api/${CONSTANT.JIRA.JIRA_REST_API_VERSION}/myself`,
      {
        headers: {
          Authorization: `Basic ${auth}`,
          Accept: "application/json",
        },
      }
    );
    return { success: true, data: response.data };
  } catch (error: any) {
    return { success: false, error };
  }
};

export const getProjects = async (jiraBaseUrl, jiraEmail, jiraApiToken) => {
  const headers = {
    Authorization: `Basic ${Buffer.from(
      `${jiraEmail}:${jiraApiToken}`
    ).toString("base64")}`,
    Accept: "application/json",
  };
  const response = await fetch(`${jiraBaseUrl}/rest/api/3/project/`, {
    headers,
  });

  console.log();

  const data = await response.json();

  return data;
};

export const generateTestRunnerPdf = async (
  projectName: string,
  result: any,
  testRunnerName: string,
  email: string,
  timeZone: string
): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 50,
      size: "A4",
      info: {
        Title: `${projectName} - Test Execution Report`,
        Author: email,
        Subject: "Test Runner Report",
        Creator: "Test Management System",
      },
    });
    const buffers: Buffer[] = [];

    doc.on("data", (chunk) => buffers.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(buffers)));
    doc.on("error", (err) => {
      reject(err instanceof Error ? err : new Error(String(err)));
    });

    const addColoredRect = (
      x: number,
      y: number,
      width: number,
      height: number,
      color: string
    ) => {
      doc.rect(x, y, width, height).fill(color);
    };

    addColoredRect(0, 0, doc.page.width, 80, "#0052CC");
    doc
      .fillColor("white")
      .fontSize(24)
      .text("TEST EXECUTION REPORT", 50, 25, { align: "center" });

    doc.fillColor("black");

    let yPosition = 100;

    doc
      .fontSize(16)
      .fillColor("#0052CC")
      .text("PROJECT INFORMATION", 50, yPosition);

    yPosition += 35;

    doc
      .moveTo(50, yPosition - 10)
      .lineTo(doc.page.width - 50, yPosition - 10)
      .strokeColor("#E0E0E0")
      .stroke();

    doc.fillColor("black").fontSize(12);

    const projectInfo = [
      { label: "Project Name:", value: projectName },
      { label: "Test Suite:", value: testRunnerName },
      {
        label: "Execution Date:",
        value: new Intl.DateTimeFormat("en-US", {
          timeZone,
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        }).format(new Date(result.createdAt)),
      },
      { label: "Executed By:", value: email },
    ];

    projectInfo.forEach((info, index) => {
      doc.fillColor("#666666").text(info.label, 50, yPosition, { width: 120 });
      doc.fillColor("black").text(info.value, 180, yPosition, { width: 350 });
      yPosition += 25;
    });

    yPosition += 30;

    doc
      .fontSize(16)
      .fillColor("#0052CC")
      .text("TEST RESULTS SUMMARY", 50, yPosition);

    yPosition += 35;

    doc
      .moveTo(50, yPosition - 10)
      .lineTo(doc.page.width - 50, yPosition - 10)
      .strokeColor("#E0E0E0")
      .stroke();

    yPosition += 15;

    // Calculate percentages
    const total = result.totalTestCase || 0;
    const passed = result.passTestCase || 0;
    const failed = result.failedTestCase || 0;
    const blocked = result.blockedTestCase || 0;
    const skipped = result.skippedTestCase || 0;
    const notRun = total - (passed + failed + skipped + blocked);

    const summaryData = [
      { label: "Total Tests", value: total, color: "#2196F3" },
      { label: "Passed", value: passed, color: "#4CAF50" },
      { label: "Failed", value: failed, color: "#F44336" },
      { label: "Blocked", value: blocked, color: "#9E9E9E" },
      { label: "Skipped", value: skipped, color: "#FF9800" },
      { label: "Not Run", value: notRun, color: "#CCCCCC" },
    ];

    const cardWidth = 150;
    const cardHeight = 70;
    const cardsPerRow = 3;
    const cardSpacing = 20;
    let cardX = 50;
    let cardY = yPosition;

    summaryData.forEach((item, index) => {
      if (index > 0 && index % cardsPerRow === 0) {
        cardY += cardHeight + cardSpacing;
        cardX = 50;
      }

      doc
        .rect(cardX, cardY, cardWidth, cardHeight)
        .fillAndStroke("#F8F9FA", "#E0E0E0");

      doc.rect(cardX, cardY, 4, cardHeight).fill(item.color);

      doc
        .fillColor("#666666")
        .fontSize(10)
        .text(item.label, cardX + 12, cardY + 12, { width: cardWidth - 20 });

      doc
        .fillColor("black")
        .fontSize(20)
        .text(item.value.toString(), cardX + 12, cardY + 30, {
          width: cardWidth - 20,
        });

      cardX += cardWidth + cardSpacing;
    });

    yPosition = cardY + cardHeight + 40;

    yPosition += 35;

    doc
      .moveTo(50, yPosition - 10)
      .lineTo(doc.page.width - 50, yPosition - 10)
      .strokeColor("#E0E0E0")
      .stroke();

    yPosition += 15;

    const progressBarHeight = 25;

    yPosition += progressBarHeight + 25;

    let legendY = yPosition;
    yPosition = legendY + 30;

    doc.end();
  });
};
export const uploadPdfToJira = async (
  jiraBaseUrl,
  ticketId: string,
  pdfBuffer: Buffer,
  authHeader: any
) => {
  const form = new FormData();
  form.append("file", pdfBuffer, {
    filename: "TestRunnerReport.pdf",
    contentType: "application/pdf",
  });

  const headers = {
    ...form.getHeaders(),
    Authorization: authHeader.headers.Authorization,
    "X-Atlassian-Token": "no-check",
  };

  const res = await axios.post(
    `${jiraBaseUrl}/rest/api/3/issue/${ticketId}/attachments`,
    form,
    { headers }
  );

  return res.data?.[0]?.content;
};

export const checkIfProjectExists = async (userId: string, name: string) => {
  return models.Projects.findOne({
    where: {
      [Op.and]: [
        where(fn("lower", col("name")), name.toLowerCase()),
        { deletedAt: null },
        { createdBy: userId },
      ],
    },
  });
};

export const createSuccessResponse = (
  res: Response,
  insertedId: string,
  axiosResponse: any,
  startTime: number,
  endTime: number
) => {
  const responseTimeMs = endTime - startTime;
  const responseDataSize = Buffer.byteLength(
    JSON.stringify({ api_send_requestId: insertedId, ...axiosResponse.data }),
    "utf8"
  );

  return handleSuccess(
    res,
    axiosResponse.data.message,
    {
      status: axiosResponse.status,
      api_send_requestId: insertedId,
      ...axiosResponse.data,
      responseTimeMs,
      responseDataSize,
    },
    {},
    200,
    ""
  );
};

export const createErrorResponse = (
  res: Response,
  insertedId: string,
  err: any,
  startTime?: number,
  endTime?: number
) => {
  const responseTimeMs = endTime && startTime ? endTime - startTime : 0;
  const isHtml =
    typeof err.response?.data === "string" &&
    err.response?.data.startsWith("<!DOCTYPE html");

  const responsePayload = isHtml
    ? err.response?.data
    : err.response?.data?.response || err.response?.data || {};

  const responseDataSize = Buffer.byteLength(
    JSON.stringify(responsePayload),
    "utf8"
  );

  return handleErrorAPIRunner(
    res,
    {
      status: err.response?.data?.status || err.response?.status || 500,
      responseTimeMs,
      responseDataSize,
      api_send_requestId: insertedId,
      isHtml,
      responsePayload,
      ...(err.response?.data?.response || err.response?.data || {}),
    },
    responsePayload,
    {},
    200,
    ""
  );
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

export const getCommonCreatedByCondition = async (user: any) => {
  const isClientAdmin = user.userType === USERTYPES.CLIENT_ADMIN;
  const isAdmin = user.userType === USERTYPES.ADMIN;

  let whereCondition: any = {};

  if (isClientAdmin || isAdmin) {
    const loggedInUser = await models.Users.findByPk(+user.id);
    const clientId = isClientAdmin ? user.id : loggedInUser.clientId;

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

  return whereCondition;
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

function getAuthHeaders(jiraUser) {
  const decryptedToken = decrypt(jiraUser.jiraApiToken).data;
  const token = `Basic ${Buffer.from(
    `${jiraUser.jiraEmail}:${decryptedToken}`
  ).toString("base64")}`;
  return {
    Authorization: token,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

export const createJiraWebhook = async (
  jiraUser,
  callbackUrl,
  jiraProjectId
) => {
  const url = `${jiraUser.jiraBaseUrl}/rest/webhooks/1.0/webhook`;

  const payload = {
    name: "Issue Deleted Sync",
    url: callbackUrl, // your backend endpoint
    events: ["jira:issue_deleted"],
    filters: {
      "issue-related-events-section": `project = ${jiraProjectId}`, // optional
    },
    excludeBody: false,
  };

  const headers = getAuthHeaders(jiraUser);

  const response = await axios.post(url, payload, { headers });
  return response.data;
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

export const getUserSubscriptionsAndPlans = async (userId: number) => {
  try {
    const userPlans = await models.UserPlans.findAll({
      where: { userId },
      attributes: [
        "id",
        "userId",
        "planId",
        "numberOfDays",
        "numberOfQa",
        "isActive",
        "planPrice",
        "subscriptionId",
        "planName",
        "planStatus",
        "createdAt",
        "deletedAt",
      ],
      include: [
        {
          model: models.Plan,
          as: "plan",
          attributes: ["id", "name", "description", "price"],
        },
        {
          model: models.Subscription,
          as: "subscription",
        },
      ],
    });

    const enrichedPlans = await Promise.all(
      userPlans.map(async (plan: any) => {
        let invoiceLinks = null;

        if (plan.subscription?.stripeSubscriptionId) {
          try {
            invoiceLinks = await getLatestInvoiceLink(
              plan.subscription.stripeSubscriptionId
            );
          } catch (err) {
            console.error(
              `Failed to fetch invoice for subscription ${plan.subscription.stripeSubscriptionId}:`,
              err
            );
          }
        }

        return {
          ...plan.toJSON(),
          invoiceLinks,
        };
      })
    );

    return {
      success: true,
      data: {
        userPlans: enrichedPlans,
      },
    };
  } catch (error) {
    console.error("Error fetching user subscriptions & plans:", error);
    return {
      success: false,
      message: "Failed to fetch user subscriptions and plans",
      error,
    };
  }
};
