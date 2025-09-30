import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode, getClient } from "../utils/helper";

import models from "../models/index";
import { GeneratedTestCaseRequest } from "../types/testcase";
import { CONSTANT, USERTYPES } from "../utils/constant";
import axios from "axios";
import { ErrorResponse } from "types/auth";
import {
  AcceptanceTestCaseRequest,
  AcceptanceTestCaseResponse,
  AcceptanceTestErrorResponse,
  GenerateTestCaseRequest,
  GenerateTestCaseResponse,
  GenerateUIAutomationCodeRequest,
  GenerateUIAutomationCodeResponse,
  SaveGeneratedTestCaseResponse,
} from "interfaces/testCase";
import { Op } from "sequelize";

export const generateTestCase = async (
  req: Request<{}, {}, GenerateTestCaseRequest>,
  res: Response<GenerateTestCaseResponse | ErrorResponse>
) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;

    const isModuleExist = await models.Modules.findOne({
      where: {
        id: +req.body.project_context.moduleId,
        deletedAt: null,
      },
      include: [{ model: models.Projects, as: "project" }],
    });

    if (!isModuleExist) {
      return handleError(
        res,
        CONSTANT.MODULE.MODULE_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Generate Test Case"
      );
    }
    if (req.body.bdd === null || req.body.bdd === undefined) {
      delete req.body.bdd;
    }

    if (
      req.body.tags !== undefined &&
      req.body.tags !== null &&
      req.body.tags !== ""
    ) {
      const existingTag = await models.Tags.findOne({
        where: { id: +req.body.tags, deletedAt: null },
      });

      req.body.tags = existingTag.value;
    } else {
      req.body.tags = "";
    }

    req.body = {
      ...req.body,
      project_context: {
        project_id: isModuleExist.project.id,
        module_id: isModuleExist.id,
        project_name: isModuleExist.project.name,
        module_name: isModuleExist.name,
      },
    };

    let response;

    try {
      response = await axios.post(
        `${fastApiBaseUrl}/api/test-cases/generate`,
        req.body
      );
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      let errorMessage;

      if (typeof detail === "string") {
        errorMessage = detail;
      } else if (typeof detail?.message === "string") {
        errorMessage = detail.message;
      } else {
        errorMessage = "Unexpected FastAPI error";
      }

      await models.AuditTrail.create({
        actionType: "AITestCaseError",
        actionMadeBy: req.user.id,
        actionTakenFor: req.user.id,
        oldEmail: null,
        newEmail: null,
        actionReason: errorMessage || "FastAPI generation error",
      });

      return handleError(
        res,
        _getError(errorMessage),
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Generate Test Case"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_GENERATE_SUCCESS,
      response.data,
      {},
      _statuscode.SUCCESS,
      "Generate Test Case"
    );
  } catch (err: unknown) {
    console.error("Error calling FastAPI:", err);

    await models.AuditTrail.create({
      actionType: "AITestCaseError",
      actionMadeBy: req.user.id,
      actionTakenFor: req.user.id,
      oldEmail: null,
      newEmail: null,
      actionReason:
        err instanceof Error ? err.message : "FastAPI generation error",
    });

    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Generate Test Case"
    );
  }
};

export const generateUIAutomationCode = async (
  req: Request<{}, {}, GenerateUIAutomationCodeRequest>,
  res: Response<GenerateUIAutomationCodeResponse | ErrorResponse>
) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;
    let response;
    try {
      response = await axios.post(
        `${fastApiBaseUrl}/api/playwright/generate-llm`,
        req.body
      );
    } catch (err: any) {
      const detail = err?.response?.data?.detail;
      let errorMessage;

      if (typeof detail === "string") {
        errorMessage = detail;
      } else if (typeof detail?.message === "string") {
        errorMessage = detail.message;
      } else {
        errorMessage = "Unexpected FastAPI error";
      }

      await models.AuditTrail.create({
        actionType: "AITestCaseError",
        actionMadeBy: req.user.id,
        actionTakenFor: req.user.id,
        oldEmail: null,
        newEmail: null,
        actionReason: errorMessage || "FastAPI generation error",
      });

      return handleError(
        res,
        _getError(errorMessage),
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Generate UI Automation Code"
      );
    }

    return handleSuccess(
      res,
      "Generate UI Automation Code successfully",
      response.data,
      {},
      _statuscode.SUCCESS,
      "Generate UI Automation Code"
    );
  } catch (err: unknown) {
    console.error("Error calling FastAPI:", err);

    await models.AuditTrail.create({
      actionType: "AITestCaseError",
      actionMadeBy: req.user.id,
      actionTakenFor: req.user.id,
      oldEmail: null,
      newEmail: null,
      actionReason:
        err instanceof Error ? err.message : "FastAPI generation error",
    });

    return handleError(
      res,
      _getError(err),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Generate UI Automation Code"
    );
  }
};

export const validateAIRequestLimit = async (
  clientId: number,
  scenarioCount: number,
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
        where: { deletedAt: null, planStatus: "active" },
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
  const testCaseLimit = accessModules?.AI.Requests ?? 0;

  const checkTestCaseCount = await models.TestCase.count({
    where: {
      deletedAt: null,
      createdBy: { [Op.in]: userIds },
      testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI,
    },
  });

  if (
    testCaseLimit !== "unlimited" &&
    checkTestCaseCount + scenarioCount > testCaseLimit
  ) {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${testCaseLimit} test cases. You already have ${checkTestCaseCount}. The generated ${scenarioCount} scenarios would exceed your limit.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Generate Test Case"
    );

    return { exceeded: true };
  }

  return { exceeded: false };
};

export const saveGeneratedTestCase = async (
  req: Request<{}, {}, GeneratedTestCaseRequest>,
  res: Response<SaveGeneratedTestCaseResponse | ErrorResponse>
) => {
  try {
    const body: GeneratedTestCaseRequest = req.body;
    const scenarios = body?.testCaseResult
      .split(/\n\s*Scenario:/) // split at "Scenario:" lines
      .slice(1) // remove the first item (Feature)
      .map((part: string) => `Scenario:${part.trim()}`);

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const { exceeded } = await validateAIRequestLimit(
        +req.user.id,
        scenarios.length,
        req,
        res
      );
      if (exceeded) return;
    } else if (
      req.user.userType === USERTYPES.QA ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const loggedInUser = await models.Users.findByPk(+req.user.id, {});
      const { exceeded } = await validateAIRequestLimit(
        +loggedInUser.clientId,
        scenarios.length,
        req,
        res
      );
      if (exceeded) return;
    }

    for (let i = 0; i < scenarios.length; i++) {
      const element = scenarios[i];
      const titleMatch = element.match(/Scenario:\s*(.+)/);
      body.title = titleMatch
        ? titleMatch[1].split("\n")[0].trim()
        : "Untitled Scenario";

      const isTestcaseExist = await models.TestCase.findOne({
        where: {
          title: body.title,
          deletedAt: null,
          moduleId: body.moduleId,
        },
      });

      if (isTestcaseExist) {
        return handleError(
          res,
          CONSTANT.TEST_CASE.TEST_CASE_ALREADY_EXISTS,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          "Generate Test Case"
        );
      }

      const existingModule = await models.Modules.findOne({
        where: {
          id: +body.moduleId,
          deletedAt: null,
        },
        include: [{ model: models.Projects, as: "project" }],
      });

      const countTestCase = await models.TestCase.findAndCountAll({
        where: {
          projectId: +existingModule.project.id,
          deletedAt: null,
        },
        order: [["id", "DESC"]],
      });

      if (!existingModule) {
        return handleError(
          res,
          CONSTANT.MODULE.MODULE_NOT_FOUND,
          req.body,
          {},
          _statuscode.NOT_FOUND,
          "Generate Test Case"
        );
      }

      const initials = existingModule.project.name
        .split(" ")
        .filter((word) => word.trim().length > 0)
        .map((word) => word[0].toUpperCase())
        .join("");

      const tempName = `${initials}-TC-temp`;
      body.testCaseResult = element;
      const testCase = await models.TestCase.create({
        ...body,
        testCaseType: CONSTANT.TEST_CASE.TEST_CASE_TYPE_ENUM.AI,
        moduleId: +existingModule.id,
        projectId: +existingModule.project.id,
        testCaseIdentifier: tempName,
        createdBy: +req.user.id,
      });

      let finalName: string;
      let moduleCode, scenarioCode;
      moduleCode = existingModule.name.substring(0, 3).toUpperCase();

      const length = Math.floor(Math.random() * 2) + 2;
      scenarioCode = "";
      for (let i = 0; i < length; i++) {
        scenarioCode +=
          CONSTANT.letters[Math.floor(Math.random() * CONSTANT.letters.length)];
      }

      if (
        !countTestCase ||
        countTestCase.count === 0 ||
        !countTestCase.rows[0]?.testCaseIdentifier
      ) {
        finalName = `TC-${moduleCode}-${scenarioCode}-001`;
      } else {
        const lastIdentifier = countTestCase.rows[0].testCaseIdentifier;
        const parts = lastIdentifier.split("-");
        const lastNumber = parseInt(parts[parts.length - 1], 10) || 0;
        const nextNumber = lastNumber + 1;
        const randomSuffix = String(nextNumber).padStart(3, "0");
        finalName = `TC-${moduleCode}-${scenarioCode}-${randomSuffix}`;
      }
      testCase.testCaseIdentifier = finalName;
      await testCase.save();
    }

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_CREATION_SUCCESS,
      {},
      {},
      _statuscode.SUCCESS,
      "Generate Test Case"
    );
  } catch (error) {
    console.error("Error in Generate Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Generate Test Case"
    );
  }
};

export const acceptanceTestCase = async (
  req: Request<{}, {}, AcceptanceTestCaseRequest>,
  res: Response<
    AcceptanceTestCaseResponse | ErrorResponse | AcceptanceTestErrorResponse
  >
) => {
  try {
    const fastApiBaseUrl = process.env.AI_BASE_URL;

    let response;

    try {
      response = await axios.post(
        `${fastApiBaseUrl}/api/refine-acceptance-criteria`,
        req.body
      );
    } catch (err: any) {
      const detail = err?.response?.data?.detail;

      return handleError(
        res,
        _getError(detail?.message),
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Refine Acceptance Criteria"
      );
    }
    return handleSuccess(
      res,
      "Refine Acceptance Criteria Executed successfully",
      response.data,
      {},
      _statuscode.SUCCESS,
      "Refine Acceptance Criteria"
    );
  } catch (error: any) {
    console.error("API call failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to call external API",
      error: error?.response?.data || error.message,
    });
  }
};
