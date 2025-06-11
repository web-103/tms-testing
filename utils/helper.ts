import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op, Sequelize } from "sequelize";
import { IUser as IUserNew } from "../interfaces/users";
import { CONSTANT, USERTYPES } from "./constant";
import axios from "axios";
import PDFDocument from "pdfkit";
import FormData from "form-data";
import { TestResult } from "../types/jira";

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
        { text: `🔄 Skipped: ${result.skippedTestCase  ?? 0}`, type: "text" },
      ],
    },
    {
      type: "paragraph",
      content: [{ text: `📊 Total: ${result.totalTestCase}`, type: "text" }],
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
    const response = await axios.get(`${jiraBaseUrl}/rest/api/${CONSTANT.JIRA.JIRA_REST_API_VERSION}/myself`, {
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: "application/json",
      },
    });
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
  email: string
): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const buffers: Buffer[] = [];

    doc.on("data", (chunk) => buffers.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(buffers)));
    doc.on("error", (err) => reject(err));

    doc.fontSize(20).text(" Test Runner Report", { align: "center" });
    doc.moveDown();
    doc.fontSize(12);

    doc.text(`Project: ${projectName}`);
    doc.text(`Suite: ${testRunnerName}`);
    doc.text(`Execution Date: ${new Date(result.createdAt).toLocaleString()}`);
    doc.text(`Executed By: ${email}`);
    doc.text(`Passed: ${result.passTestCase}`);
    doc.text(`Failed: ${result.failedTestCase}`);
    doc.text(`Skipped: ${result.skippedTestCase}`);
    doc.text(`Blocked: ${result.blockedTestCase || 0}`);
    doc.text(`Total: ${result.totalTestCase}`);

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
