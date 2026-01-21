import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, USERTYPES } from "../utils/constant";
import {
  _statuscode,
  createSearchCondition,
  getClient,
  getFEUrl,
  isAccessibleRoute,
  SortOrder,
} from "../utils/helper";
import { exec, execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";
import { sendUIAutomationTestResult } from "./../services/emailService";
import archiver from "archiver";
import { Op, Sequelize, where } from "sequelize";
import { createPlaywrightScriptTestHistory } from "./playwrightScriptTestHistoryController";
import { uploadZip } from "./../utils/fileUpload";
import { UploadedFile } from "express-fileupload";
import { addJob, jobQueue } from "./../utils/jobQueue";
import { userSocketMap } from "../services/socketManager";
import axios from "axios";
import { decrypt } from "../config/decrypt";

const execAsync = promisify(exec);

export const createPlaywrightReport = async (req: Request, res: Response) => {
  try {
    const folder = path.resolve(__dirname, "../../playwright");
    const feUrl = getFEUrl(req);

    console.log("Resolved folder:", folder);
    if (!fs.existsSync(folder)) {
      return handleError(
        res,
        "Playwright folder not found.",
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Creating playwright report",
        {}
      );
    }

    const { stdout, stderr } = await execAsync("npx playwright test", {
      cwd: folder,
    });

    const folder1 = path.resolve(__dirname, "../playwright/playwright-report");
    console.log("folder1 ,", folder1);
    execAsync(
      "npx playwright show-report playwright/dist/playwright/playwright-report",
      {
        // cwd: folder1,
      }
    );
    console.log("✅ Test run complete");
    // console.log("📄 stdout:", data);
    if (stderr) console.error("⚠️ stderr:", stderr);

    return handleSuccess(
      res,
      "PLAYWRIGHT_REPORT_SUCCESS",
      {
        data: `${feUrl}/playwright-report`,
      },
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("error ", error);

    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Role"
    );
  }
};

export const validateAddScriptLimit = async (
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
  const scriptLimit = accessModules?.UiAutomation.script ?? 0;

  const checkScriptCount = await models.PlaywrightScript.count({
    where: {
      deletedAt: null,
      createdBy: { [Op.in]: userIds },
    },
  });

  if (checkScriptCount >= scriptLimit && scriptLimit !== "unlimited") {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${scriptLimit} scripts. Please upgrade your plan to add more scripts.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create Test Case"
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

export const addPlaywrightData = async (req: Request, res: Response) => {
  try {
    const clientId = req.user.id;
    const body = req.body;
    const projectId = atob(body.projectId);

    const exists = await models.PlaywrightScript.findOne({
      where: {
        projectId,
        title: body.test_name,
        deletedAt: null,
      },
      attributes: ["id"],
    });

    if (exists) {
      return handleError(
        res,
        "An automated test with this title already exists.",
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Test Case"
      );
    }

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const { exceeded } = await validateAddScriptLimit(+clientId, req, res);
      if (exceeded) return;
    } else if (
      req.user.userType === USERTYPES.QA ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const loggedInUser = await models.Users.findByPk(+clientId, {});
      const { exceeded } = await validateAddScriptLimit(
        +loggedInUser.clientId,
        req,
        res
      );
      if (exceeded) return;
    }
    let specFileName = "";
    let specFilePath = "";

    let folder = path.resolve(__dirname, `../../playwright/${body.projectId}`);
    if (body.language === "JavaScript") {
      console.log("Resolved folder:", folder);
      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
      }
      const subFolder = path.resolve(folder, `tests`);
      if (!fs.existsSync(subFolder)) {
        fs.mkdirSync(subFolder, { recursive: true });
      }

      const attachmentFolder = path.resolve(subFolder, "attachment");
      if (!fs.existsSync(attachmentFolder)) {
        fs.mkdirSync(attachmentFolder, { recursive: true });
      }

      // Create playwright.config.ts file
      const sourceConfig = path.resolve(
        __dirname,
        `../../playwright/playwright.config.ts`
      );
      const targetConfig = path.resolve(folder, `playwright.config.ts`);

      fs.copyFileSync(sourceConfig, targetConfig);

      const sourceConfigSummery = path.resolve(
        __dirname,
        `../../playwright/summary-reporter.js`
      );
      const targetConfigSummery = path.resolve(folder, `summary-reporter.js`);

      fs.copyFileSync(sourceConfigSummery, targetConfigSummery);

      const randomString = Math.random().toString(36).substring(2, 8);
      specFileName = `${randomString}.spec.ts`;
      specFilePath = path.resolve(subFolder, specFileName);

      let specContent = body.content;

      if (specContent.startsWith('"') && specContent.endsWith('"')) {
        specContent = specContent.slice(1, -1);
      }

      specContent = specContent.replace(/\\"/g, '"').replace(/\\n/g, "\n");

      fs.writeFileSync(specFilePath, specContent.trim());
    } else if (body.language === "C#") {
      const projectRoot = path.resolve(
        __dirname,
        `../../playwright-csharp/Projects/${body.projectId}`
      );
      const dotnetProjectDir = path.resolve(projectRoot, "PlaywrightTests");
      const testsFolder = path.resolve(dotnetProjectDir, "Tests");

      console.log("🚀 ~ addPlaywrightData (C#) ~ projectRoot:", projectRoot);

      // If the per-project PlaywrightTests project does not exist, initialize it
      if (!fs.existsSync(dotnetProjectDir)) {
        console.log("Creating C# Playwright project at:", dotnetProjectDir);

        if (!fs.existsSync(projectRoot)) {
          fs.mkdirSync(projectRoot, { recursive: true });
        }

        try {
          // dotnet new nunit -n PlaywrightTests
          await execAsync("dotnet new nunit -n PlaywrightTests", {
            cwd: projectRoot,
          });
          // Remove default UnitTest1.cs created by dotnet new
          try {
            const defaultTestFile = path.resolve(dotnetProjectDir, "UnitTest1.cs");
            if (fs.existsSync(defaultTestFile)) {
              fs.unlinkSync(defaultTestFile);
            }
          } catch (e) { }

          // Copy template files into the new PlaywrightTests project
          const templateRoot = process.cwd();

          const filesToCopy = [
            "PlaywrightTests.csproj",
            "ExtentManager.cs",
            "BaseTest.cs",
          ];

          for (const fileName of filesToCopy) {
            const source = path.resolve(templateRoot, fileName);
            const target = path.resolve(dotnetProjectDir, fileName);
            if (fs.existsSync(source)) {
              fs.copyFileSync(source, target);
            }
          }

          // Ensure Tests folder exists
          if (!fs.existsSync(testsFolder)) {
            fs.mkdirSync(testsFolder, { recursive: true });
          }

          // dotnet restore
          await execAsync("dotnet restore", { cwd: dotnetProjectDir });

          // dotnet build
          await execAsync("dotnet build", { cwd: dotnetProjectDir });

          // playwright install (for .NET)
          try {
            await execAsync("dotnet playwright install", { cwd: dotnetProjectDir });
          } catch (e) {
            console.log("⚠️ playwright install (C#) failed or is unavailable:", e);
          }
        } catch (e) {
          console.log("❌ Error initializing C# Playwright project:", e);
        }
      } else {
        // Ensure Tests folder exists when project already initialized
        if (!fs.existsSync(testsFolder)) {
          fs.mkdirSync(testsFolder, { recursive: true });
        }
      }

      const folder = testsFolder;
      const match = body.content.match(/class\s+([A-Za-z0-9_]+)/);
      console.log("🚀 ~ addPlaywrightData ~ match:", match[1]);
      const randomString = Math.random().toString(36).substring(2, 8);
      specFileName = `${match[1]}.cs`;
      specFilePath = path.resolve(folder, specFileName);
      console.log("🚀 ~ addPlaywrightData ~ specFilePath:", specFilePath);

      let specContent = body.content;

      if (specContent.startsWith('"') && specContent.endsWith('"')) {
        specContent = specContent.slice(1, -1);
      }

      specContent = specContent.replace(/\\"/g, '"').replace(/\\n/g, "\n");

      fs.writeFileSync(specFilePath, specContent.trim());
    }
    const created = await models.PlaywrightScript.create({
      projectId: atob(body.projectId),
      createdBy: +req.user.id,
      fileName: specFileName,
      filePath: specFilePath,
      isDeleted: false,
      language: body.language,
      script: body.content,
      title: body.test_name,
      urlLink: body.page_url,
      testCaseId: body.testCaseId || null,
      jiraTickets: body.jiraTickets ? JSON.parse(body.jiraTickets) : null,
      scenario: JSON.stringify(body.multipleTest) || null,
    });

    if (created && body.testCaseId) {
      const testCase = await models.TestCase.findOne({
        where: { id: +body.testCaseId, deletedAt: null },
      });
      await models.TestCase.update(
        {
          oldTestCaseType: testCase?.testCaseType,
          testCaseType: "AUTOMATED",
          updatedAt: new Date(),
        },
        {
          where: { id: +body.testCaseId, deletedAt: null },
        }
      );
    }

    let files: UploadedFile[] = [];
    if (req.files && "attachments" in req.files) {
      if (Array.isArray((req.files as any).attachments)) {
        files = (req.files as any).attachments;
      } else {
        files = [(req.files as any).attachments];
      }
    }

    let fileIndex = 0;
    const fullData = [];
    const testSteps =
      typeof body.test_steps === "string"
        ? JSON.parse(body.test_steps)
        : body.test_steps;

    for (let index = 0; index < testSteps.length; index++) {
      const element = testSteps[index];

      if (element.action === "setInputFiles" && files[fileIndex]) {
        const attachmentFolder = path.resolve(
          folder,
          "PlaywrightTests",
          "attachment"
        );
        if (!fs.existsSync(attachmentFolder)) {
          fs.mkdirSync(attachmentFolder, { recursive: true });
        }

        const uploadedFile = files[fileIndex];
        const uniqueFileName = uploadedFile.name;
        const savedFilePath = path.resolve(attachmentFolder, uniqueFileName);

        uploadedFile.mv(savedFilePath);

        element.savedFilePath = savedFilePath;
        element.text = uniqueFileName;

        fileIndex++;
      }

      fullData.push({
        playwrightScriptId: created.id,
        action: element.action,
        selector: element.selector,
        assertOption: element?.text ?? null,
        isDeleted: false,
      });
    }

    await models.PlaywrightScriptTest.bulkCreate(fullData);

    return handleSuccess(
      res,
      "PLAYWRIGHT_REPORT_SUCCESS",
      {},
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("error ", error);

    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Role"
    );
  }
};

export const getPlaywrightCreationHistory = async (
  req: Request,
  res: Response
) => {
  try {
    const { page, size, search, sortby, sortorder, projectId } = req.query;
    const { limit, offset } = getPagination(+page, +size);

    let whereCondition: { [key: string]: any } = {
      deletedAt: null,
    };

    const decodedProjectId = projectId ? atob(projectId as string) : null;

    if (decodedProjectId) {
      whereCondition = {
        ...whereCondition,
        projectId: decodedProjectId,
      };
    }

    const isAccess = await isAccessibleRoute(req.user, decodedProjectId);

    if (!isAccess) {
      return handleError(
        res,
        "User does not have access to this project",
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Get Dashboard Project Counts"
      );
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchLower = `%${search.trim().toLowerCase()}%`;

      const idCondition = Sequelize.where(
        Sequelize.cast(Sequelize.col("PlaywrightScriptModel.id"), "TEXT"),
        { [Op.iLike]: searchLower }
      );

      const titleCondition = { title: { [Op.iLike]: searchLower } };
      const urlLinkCondition = { urlLink: { [Op.iLike]: searchLower } };

      const fullNameCondition = Sequelize.where(
        Sequelize.fn(
          "concat",
          Sequelize.col("created_user.first_name"),
          " ",
          Sequelize.col("created_user.last_name")
        ),
        {
          [Op.iLike]: searchLower,
        }
      );

      whereCondition = {
        ...whereCondition,
        [Op.or]: [
          idCondition,
          titleCondition,
          urlLinkCondition,
          fullNameCondition,
        ],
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
      orderby = [[sortByString, sortOrderString]];
    }

    const createHistory = await models.PlaywrightScript.findAndCountAll({
      where: whereCondition,
      limit,
      offset,
      order: orderby,
      distinct: true,
      include: [
        {
          model: models.TestCase,
          as: "testCase",
          attributes: ["id", "title", "description", "testCaseIdentifier"],
        },
        {
          model: models.Users,
          as: "created_user",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
    });

    return handleSuccess(
      res,
      "PLAYWRIGHT_REPORT_SUCCESS",
      getPaginationData({ ...createHistory }, +page, limit),
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("error in creating playwright history", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Getting playwright history"
    );
  }
};

export const getPlaywrightHistoryById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const projectId = req.query.projectId;

    const playwrightData = await models.PlaywrightScript.findOne({
      where: {
        id: id,
        deletedAt: null,
        projectId: atob(projectId as any),
      },
      include: [
        {
          model: models.PlaywrightScriptTest,
          as: "test_data",
          separate: true,
          order: [["id", "ASC"]],
        },
        {
          model: models.Users,
          as: "created_user",
        },
        {
          model: models.Projects,
          as: "project_details",
        },
      ],
    });

    let jiraTicketsWithSummary = [];

    if (
      playwrightData &&
      playwrightData.jiraTickets &&
      playwrightData.jiraTickets.length > 0
    ) {
      const project = await models.Projects.findOne({
        where: {
          deletedAt: null,
          id: atob(projectId as any),
        },
        attributes: ["id"],
        include: [
          {
            model: models.JiraIntegration,
            as: "jiraIntegration",
            attributes: [
              "jiraProjectId",
              "jiraApiToken",
              "jiraEmail",
              "jiraBaseUrl",
            ],
            required: false,
            where: {
              projectId: atob(projectId as any),
              deletedAt: null,
            },
          },
        ],
      });

      if (project && project.jiraIntegration) {
        const decryptedToken = decrypt(
          project.jiraIntegration.jiraApiToken
        ).data;
        const authHeader = {
          headers: {
            Authorization: `Basic ${Buffer.from(
              `${project.jiraIntegration.jiraEmail}:${decryptedToken}`
            ).toString("base64")}`,
            "Content-Type": "application/json",
          },
        };

        const baseUrl = project.jiraIntegration.jiraBaseUrl.replace(/\/$/, "");

        let ticketKeys: string[] = [];

        try {
          if (typeof playwrightData.jiraTickets === "string") {
            const parsed = JSON.parse(playwrightData.jiraTickets);

            if (Array.isArray(parsed)) {
              ticketKeys = parsed;
            } else {
              ticketKeys = [parsed];
            }
          } else if (Array.isArray(playwrightData.jiraTickets)) {
            ticketKeys = playwrightData.jiraTickets;
          } else {
            ticketKeys = [String(playwrightData.jiraTickets)];
          }
        } catch (error) {
          ticketKeys = [playwrightData.jiraTickets];
        }

        const ticketPromises = ticketKeys.map(async (ticketKey: string) => {
          try {
            const response = await axios.get(
              `${baseUrl}/rest/api/3/issue/${ticketKey}`,
              authHeader
            );

            return {
              key: ticketKey,
              summary: response.data.fields.summary,
            };
          } catch (error: any) {
            console.error(
              `Failed to fetch Jira ticket ${ticketKey}:`,
              error.message
            );
            return;
          }
        });

        jiraTicketsWithSummary = await Promise.all(ticketPromises);
      }
    }

    const responsePayload = {
      ...playwrightData.toJSON(),
      jiraTicketsDetails: jiraTicketsWithSummary,
    };

    return handleSuccess(
      res,
      "PLAYWRIGHT_REPORT_SUCCESS",
      responsePayload,
      {},
      _statuscode.SUCCESS,
      ""
    );
  } catch (error) {
    console.log("error in creating playwright history ", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Getting playwright history"
    );
  }
};

export const deletePlaywrightHistoryById = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    const playwrightData = await models.PlaywrightScript.findOne({
      where: {
        id: id,
        deletedAt: null,
      },
    });

    if (playwrightData.testCaseId) {
      const testCase = await models.TestCase.findOne({
        where: { id: +playwrightData.testCaseId, deletedAt: null },
      });

      if (testCase) {
        await models.TestCase.update(
          { testCaseType: testCase.oldTestCaseType, updatedAt: new Date() },
          { where: { id: playwrightData.testCaseId, deletedAt: null } }
        );
      }
    }

    if (!playwrightData) {
      return handleError(
        res,
        "Playwright Data not found",
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Deleting playwright history",
        {}
      );
    }

    await models.PlaywrightScript.update(
      {
        deletedAt: new Date(),
      },
      {
        where: {
          id,
        },
      }
    );

    await models.PlaywrightScriptTest.update(
      {
        deletedAt: new Date(),
      },
      {
        where: {
          playwrightScriptId: id,
        },
      }
    );

    handleSuccess(
      res,
      "Test script has been deleted successfully.",
      {},
      {},
      _statuscode.SUCCESS,
      "Deleting playwright history"
    );
  } catch (error) {
    console.log("error in deleting playwright history ", error);
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Deleting playwright history"
    );
  }
};

export const updatePlaywrightHistoryById = async (
  req: Request,
  res: Response
) => {
  try {
    const id = req.params.id;

    const playwrightData = await models.PlaywrightScript.findOne({
      where: {
        id: id,
        deletedAt: null,
      },
    });

    if (!playwrightData) {
      return handleError(
        res,
        "Playwright Data not found",
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Update playwright history",
        {}
      );
    }

    await models.PlaywrightScript.update(
      {
        script: req.body.script,
      },
      {
        where: {
          id,
        },
      }
    );

    await models.PlaywrightScriptTest.update(
      {
        deletedAt: new Date(),
      },
      {
        where: {
          playwrightScriptId: id,
        },
      }
    );
    try {
      const folder = path.resolve(
        __dirname,
        playwrightData.language === "C#"
          ? `../../playwright-csharp/Projects/${req.body.projectid}/PlaywrightTests`
          : `../../playwright/${req.body.projectid}`
      );
      const subFolder = path.resolve(
        folder,
        playwrightData.language === "C#" ? `Tests` : `tests`
      );
      const specFilePath = path.resolve(subFolder, req.body.fileName);
      const specContent = JSON.parse(req.body.script);
      fs.writeFileSync(specFilePath, specContent, "utf-8");
    } catch (error: any) {
      return handleError(
        res,
        error.message || "Unknown error occurred", // actual error message
        req.body,
        {},
        _statuscode.SERVER_ERROR,
        "Updated playwright history"
      );
    }

    handleSuccess(
      res,
      "Playwright Updated Successfully",
      {},
      {},
      _statuscode.SUCCESS,
      "Updated playwright history"
    );
  } catch (error) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Updated playwright history"
    );
  }
};

export const zipPlaywrightReport = async (
  reportDir: string,
  outputZipPath: string
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputZipPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", () => {
      console.log(
        `✅ Zipped report: ${outputZipPath} (${archive.pointer()} bytes)`
      );
      resolve();
    });

    archive.on("error", (err) => reject(err));

    archive.pipe(output);
    archive.directory(reportDir, false); // include all files in root
    archive.finalize();
  });
};

export const runPlaywright = async (req: Request, res: Response) => {
  const id = req.params.id;
  const historyIds = req.body.ids;
  const email = req.user.email;
  const userId = req.user.id;
  const rootPath = process.cwd();
  let testFolder = path.join(rootPath, "playwright", id);
  let testFolderdir = path.join(rootPath, "playwright");
  let language = "JavaScript";
  let projectId = 0;

  try {
    let fileArgs = "";
    if (Array.isArray(historyIds) && historyIds.length > 0) {
      const scripts = await models.PlaywrightScript.findAll({
        where: { id: historyIds },
        raw: true,
      });
      projectId = scripts[0]?.projectId || 0;
      language = scripts[0]?.language || "JavaScript";
      console.log("🚀 ~ runPlaywright ~ language:", language);
      testFolder = path.join(
        rootPath,
        language === "JavaScript" ? "playwright" : "playwright-csharp",
        id
      );
      testFolderdir = path.join(
        rootPath,
        language === "JavaScript" ? "playwright" : "playwright-csharp"
      );
      const filePaths =
        language === "JavaScript"
          ? scripts
            .map((s) => s.fileName?.trim())
            .filter(Boolean)
            .map((n) => `tests/${n}`)
          : scripts
            .map((s) => s.fileName?.trim())
            .filter(Boolean)
            .map((n) => n);
      if (filePaths.length > 0) fileArgs = filePaths.join(" ");
    }
    const socketId = userSocketMap.get(Number(userId));
    await addJob(
      {
        testFolderdir,
        fileArgs,
        testFolder,
        historyIds,
        userId,
        email,
        projectId,
        language,
      },
      socketId
    );
    return handleSuccess(
      res,
      "Playwright Updated Successfully",
      {},
      {},
      _statuscode.SUCCESS,
      "Updated playwright history"
    );
  } catch (err) {
    console.error("Error processing playwright job:", err);
  }

  // API response is immediate (job is queued)
  return handleSuccess(
    res,
    "PLAYWRIGHT_REPORT_QUEUED",
    { queued: true },
    {},
    _statuscode.SUCCESS,
    "Job added to queue"
  );
};

export const runPlaywrightCICD = async (req: Request, res: Response) => {
  let projectId;
  console.log(req.query, "req.query====>");

  if (req.query.projectId) {
    projectId = atob(req.query.projectId as string);
  }
  const historyIds = (req.query.id as string)
    ? (req.query.id as string).split(",").map((id) => id.trim())
    : [];
  console.log("🚀 ~ runPlaywrightCICD ~ historyIds:", historyIds);

  const email = req.query.email;
  let testFolder = "";
  let testFolderdir = "";
  let language = "JavaScript";
  const getUser = await models.Users.findOne({ where: { email: email } });
  console.log("🚀 ~ runPlaywrightCICD ~ getUser:", getUser);
  if (getUser) {
    let id = "";
    let userId = getUser.id;
    const rootPath = process.cwd();

    try {
      let fileArgs = "";
      console.log(historyIds, "historyIds==>");
      if (Array.isArray(historyIds) && historyIds.length > 0) {
        let obj = {};
        if (projectId) {
          obj = { projectId, createdBy: userId };
        } else {
          obj = { id: historyIds };
        }
        console.log(obj, "obj===>");

        const scripts = await models.PlaywrightScript.findAll({
          where: obj,
          raw: true,
        });
        projectId = scripts[0]?.projectId || 0;
        id = projectId && btoa(String(projectId));
        language = scripts[0]?.language || "JavaScript";
        language = scripts[0]?.language || "JavaScript";
        testFolder = path.join(
          rootPath,
          language === "JavaScript" ? "playwright" : "playwright-csharp",
          id
        );
        testFolderdir = path.join(
          rootPath,
          language === "JavaScript" ? "playwright" : "playwright-csharp"
        );
        const filePaths =
          language === "JavaScript"
            ? scripts
              .map((s) => s.fileName?.trim())
              .filter(Boolean)
              .map((n) => `tests/${n}`)
            : scripts
              .map((s) => s.fileName?.trim())
              .filter(Boolean)
              .map((n) => n);

        if (filePaths.length > 0) fileArgs = filePaths.join(" ");
      }
      console.log(
        {
          testFolderdir,
          fileArgs,
          testFolder,
          historyIds,
          userId,
          email,
          projectId,
          language,
        },
        "adasdasdad"
      );

      await addJob(
        {
          testFolderdir,
          fileArgs,
          testFolder,
          historyIds,
          userId,
          email,
          projectId,
          language,
        },
        ""
      );
      return handleSuccess(
        res,
        "Playwright Updated Successfully",
        {},
        {},
        _statuscode.SUCCESS,
        "Updated playwright history"
      );
    } catch (err) {
      console.error("Error processing playwright job:", err);
    }

    // API response is immediate (job is queued)
    return handleSuccess(
      res,
      "PLAYWRIGHT_REPORT_QUEUED",
      { queued: true },
      {},
      _statuscode.SUCCESS,
      "Job added to queue"
    );
  } else {
    return handleError(
      res,
      "User not found",
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "User not found",
      {}
    );
  }
};

export const getActiveJob = async (req: Request, res: Response) => {
  const userId = req.user.id;
  const jobs = await jobQueue.getActive();
  const waiting = await jobQueue.getWaiting();

  const userJobs = [...jobs, ...waiting].filter(
    (job) => Number(job.data.userId) === Number(userId)
  );
  const result = userJobs.map((job) => ({
    jobId: job.data.historyIds,
    status: job.finishedOn
      ? "completed"
      : job.processedOn
        ? "active"
        : "waiting",
  }));

  // API response is immediate (job is queued)
  return handleSuccess(
    res,
    "PLAYWRIGHT_REPORT_QUEUED",
    result,
    {},
    _statuscode.SUCCESS,
    "Job added to queue"
  );
};

export const queuerunPlaywright = async (data: any) => {
  const {
    testFolderdir,
    fileArgs,
    testFolder,
    historyIds,
    userId,
    email,
    projectId,
  } = data;
  console.log("🚀 ~ queuerunPlaywright ~ data:", data);
  console.log(testFolderdir, "testFolderdir==>");
  await execAsync("npm install", { cwd: testFolderdir });
  const testCommand = `npx playwright test ${fileArgs}`;
  console.log("▶️ Running:", testCommand);

  try {
    console.log(testFolder, "testFolder==>");
    try {
      const { stdout } = await execAsync(testCommand, { cwd: testFolder });
      console.log("✅ Test output:\n", stdout);
    } catch (error) {
      console.log("🚀 ~ queuerunPlaywright ~ error:", error);
    }
    const summaryPath = path.join(testFolder, "dist/playwright/summary.json");
    const reportDir = path.join(
      testFolder,
      "dist/playwright/playwright-report"
    );
    const zipPath = path.join(testFolder, "report.zip");

    await zipPlaywrightReport(reportDir, zipPath);
    const s3Path = await uploadZip(zipPath);

    if (fs.existsSync(summaryPath)) {
      const summary = JSON.parse(fs.readFileSync(summaryPath, "utf-8"));
      await createPlaywrightScriptTestHistory({
        playwrightScriptTestIds: historyIds,
        projectId,
        totalTestCase: summary.total || 0,
        passTestCase: summary.passed || 0,
        failedTestCase: summary.failed || 0,
        skippedTestCase: summary.skipped || 0,
        userId,
        email,
        s3FilePath: s3Path,
      });
    }

    const newUser = await models.Users.findOne({
      where: { email, deletedAt: null },
    });

    await sendUIAutomationTestResult(
      newUser,
      `✅ UI Automation Test Report – ${new Date().toLocaleDateString()}`,
      zipPath
    );
  } catch (err) {
    console.log("❌ Test run error:", err);
  }

  // reports
};

export const queuerunPlaywrightCSharp = async (data: any) => {
  const {
    testFolderdir,
    fileArgs,
    testFolder,
    historyIds,
    userId,
    email,
    projectId,
  } = data;
  if (!testFolderdir || !projectId) {
    try {
      console.error("Missing required fields for C# run", {
        testFolderdir,
        projectId,
      });
    } catch (e) { }
    return;
  }
  let stdout = "";
  let s3Path = "";
  const projectIdS = btoa(String(projectId));
  const dotnetProjectDir = path.join(
    testFolderdir,
    "Projects",
    projectIdS,
    "PlaywrightTests"
  );
  const reportDir = path.join(
    dotnetProjectDir,
    "bin/Debug/net6.0/Reports"
  );
  if (fs.existsSync(reportDir)) {
    fs.readdirSync(reportDir).forEach((file) => {
      const curPath = path.join(reportDir, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        fs.rmSync(curPath, { recursive: true, force: true });
      } else {
        fs.unlinkSync(curPath); // Delete file
      }
    });
    console.log(`🧹 Cleared report directory: ${reportDir}`);
  } else {
    fs.mkdirSync(reportDir, { recursive: true });
    console.log(`📂 Created report directory: ${reportDir}`);
  }
  const zipPath = path.join(
    testFolderdir,
    "Projects",
    projectIdS,
    "Tests",
    "report.zip"
  );
  const summaryPath = path.join(reportDir, "summary.json");

  try {
    // Construct the filter string for dotnet test
    const testFilters = fileArgs
      .split(" ") // Split fileArgs into individual test file names
      .map((file) => `FullyQualifiedName~${file.replace(".cs", "")}`) // Convert file names to FullyQualifiedName filters
      .join("|"); // Join them with the OR operator (no spaces!)

    const testCommand = `dotnet test --filter "${testFilters}"`; // Wrap filter in quotes
    console.log("▶️ Running:", testCommand);

    try {
      const testPath = path.join(dotnetProjectDir, "PlaywrightTests.csproj");
      const safePath = process.env.PATH || "/usr/local/bin:/usr/bin:/bin";
      console.log("🚀 ~ queuerunPlaywrightCSharp ~ testPath:", testPath);

      const result = await execAsync(testCommand, {
        cwd: path.dirname(testPath),
        shell: process.platform === "win32" ? undefined : "/bin/bash", // only for Ubuntu
        env: {
          ...process.env,
          PATH: `${safePath}:/snap/bin`, // ensures dotnet is visible
          PROJECT_ID: String(projectId),
        },
      });
      stdout = result.stdout || "";
      console.log("🚀 ~ queuerunPlaywrightCSharp ~ result:", stdout);
    } catch (error: any) {
      console.log(
        "🚀 ~ queuerunPlaywrightCSharp ~ error:",
        error?.message || error
      );
      stdout = (error && error.stdout) || "";
      console.log("🚀 ~ queuerunPlaywrightCSharp ~ error:", error?.stdout);
    }
    // Execute the command

    const summaryLine = stdout
      .split("\n")
      .find((line) => line.includes("Failed:") && line.includes("Passed:"));
    // Parse summary counts
    const summary = summaryLine
      ? {
        failed: parseInt(summaryLine.match(/Failed:\s+(\d+)/)?.[1] || "0"),
        passed: parseInt(summaryLine.match(/Passed:\s+(\d+)/)?.[1] || "0"),
        skipped: parseInt(summaryLine.match(/Skipped:\s+(\d+)/)?.[1] || "0"),
        total: parseInt(summaryLine.match(/Total:\s+(\d+)/)?.[1] || "0"),
        duration: summaryLine.match(/Duration:\s+([0-9]+)\s*s/)?.[1] || "",
      }
      : { failed: 0, passed: 0, skipped: 0, total: 0, duration: "" };
    console.log("🚀 ~ queuerunPlaywrightCSharp ~ summary:", summary);

    // Save summary JSON (optional)
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));

    // Zip the report folder (ensure output directory exists)
    const zipOutDir = path.dirname(zipPath);
    if (!fs.existsSync(zipOutDir)) {
      fs.mkdirSync(zipOutDir, { recursive: true });
    }
    try {
      await zipPlaywrightReport(reportDir, zipPath);
    } catch (error) {
      console.log("🚀 ~ queuerunPlaywrightCSharp ~ error:", error);
    }
    try {
      s3Path = await uploadZip(zipPath);
    } catch (error) {
      console.log("🚀 ~ queuerunPlaywrightCSharp ~ error:", error);
    }

    // Example DB insert or API call
    if (fs.existsSync(summaryPath)) {
      await createPlaywrightScriptTestHistory({
        playwrightScriptTestIds: historyIds,
        projectId,
        totalTestCase: summary.total,
        passTestCase: summary.passed,
        failedTestCase: summary.failed,
        skippedTestCase: summary.skipped,
        userId,
        email,
        s3FilePath: s3Path,
      });
    }
    const newUser = await models.Users.findOne({
      where: { email, deletedAt: null },
    });

    await sendUIAutomationTestResult(
      newUser,
      `✅ UI Automation Test Report – ${new Date().toLocaleDateString()}`,
      zipPath
    );
    console.log("✅ Summary JSON created:", summary);

    console.log("✅ Test history created successfully!");
    return;
  } catch (error) {
    console.error("🚀 ~ queuerunPlaywrightCSharp ~ error:", error);
    return;
  }
};
