import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH, USERTYPES } from "../utils/constant";
import { _statuscode, createSearchCondition, getFEUrl, isAccessibleRoute, SortOrder } from "../utils/helper";
import { exec, execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";
import { sendUIAutomationTestResult } from "./../services/emailService";
import archiver from "archiver";
import { Op } from "sequelize";
import { createPlaywrightScriptTestHistory } from "./playwrightScriptTestHistoryController";
import { uploadZip } from "./../utils/fileUpload";
import { addJob } from "./../utils/jobQueue";

const execAsync = promisify(exec);

export const createPlaywrightReport = async (req: Request, res: Response) => {
  try {
    const folder = path.resolve(__dirname, "../playwright");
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
      "npx playwright show-report dist/playwright/dist/playwright/playwright-report",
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

    const body = req.body;
    const folder = path.resolve(__dirname, `../playwright/${body.projectId}`);

    console.log("Resolved folder:", folder);
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }
    const subFolder = path.resolve(folder, `tests`);
    if (!fs.existsSync(subFolder)) {
      fs.mkdirSync(subFolder, { recursive: true });
    }

    // Create playwright.config.ts file
    const sourceConfig = path.resolve(
      __dirname,
      `../playwright/playwright.config.js`
    );
    const targetConfig = path.resolve(folder, `playwright.config.js`);

    fs.copyFileSync(sourceConfig, targetConfig);

    const sourceConfigSummery = path.resolve(
      __dirname,
      `../playwright/summary-reporter.js`
    );
    const targetConfigSummery = path.resolve(folder, `summary-reporter.js`);

    fs.copyFileSync(sourceConfigSummery, targetConfigSummery);

    const randomString = Math.random().toString(36).substring(2, 8);
    const specFileName = `${randomString}.spec.ts`;
    const specFilePath = path.resolve(subFolder, specFileName);

    const specContent = JSON.parse(body.content);

    fs.writeFileSync(specFilePath, specContent.trim());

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
      jiraTickets: body.jiraTickets || null,
    });

    if (body.test_steps && body.test_steps.length > 0) {
      const fullData = [];
      for (let index = 0; index < body.test_steps.length; index++) {
        const element = body.test_steps[index];
        fullData.push({
          playwrightScriptId: created.id,
          action: element.action,
          selector: element.selector,
          assertOption: element?.text,
          isDeleted: false,
        });
      }

      await models.PlaywrightScriptTest.bulkCreate(fullData);
    }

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

    if (projectId) {
      whereCondition = {
        ...whereCondition,
        projectId: atob(projectId as any),
      };
    }

    const isAccess = await isAccessibleRoute(req.user, atob(projectId as any));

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
      const searchValue = createSearchCondition(search.trim(), [
        "title",
        "urlLink",
      ]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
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
    return handleSuccess(
      res,
      "PLAYWRIGHT_REPORT_SUCCESS",
      playwrightData,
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
      "Playwright Deleted Success",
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
        `../playwright/${req.body.projectid}`
      );
      const subFolder = path.resolve(folder, `tests`);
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
  const testFolder = path.join(rootPath, "dist", "playwright", id);
  const testFolderdir = path.join(rootPath, "dist", "playwright");
  let projectId = 0;

  try {
    let fileArgs = "";
    if (Array.isArray(historyIds) && historyIds.length > 0) {
      const scripts = await models.PlaywrightScript.findAll({
        where: { id: historyIds },
        raw: true,
      });
      projectId = scripts[0]?.projectId || 0;
      const filePaths = scripts
        .map((s) => s.fileName?.trim())
        .filter(Boolean)
        .map((n) => `tests/${n}`);
      if (filePaths.length > 0) fileArgs = filePaths.join(" ");
    }
    await addJob({ testFolderdir, fileArgs, testFolder, historyIds, userId, email });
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

// export const runPlaywright = async (req: Request, res: Response) => {
//   const id = req.params.id;
//   const historyIds = req.body.ids;
//   const email = req.user.email;
//   const rootPath = process.cwd();
//   const testFolder = path.join(rootPath, "dist", "playwright", id);
//   console.log("🚀 ~ runPlaywright ~ testFolder:", testFolder);
//   const testFolderdir = path.join(rootPath, "dist", "playwright");
//   let projectId = 0;
//   try {
//     const command1 = "npm install";
//     console.log("🚀 ~ runPlaywright ~ command1:", command1);
//     const { stdout: installOut } = await execAsync(command1, {
//       cwd: testFolderdir,
//     });
//     console.log("🚀 ~ npm install output:", installOut);

//     handleSuccess(
//       res,
//       "PLAYWRIGHT_REPORT_SUCCESS",
//       { output: "" },
//       {},
//       _statuscode.SUCCESS,
//       ""
//     );
//     let fileArgs = "";
//     if (Array.isArray(historyIds) && historyIds.length > 0) {
//       const scripts = await models.PlaywrightScript.findAll({
//         where: { id: historyIds },
//         raw: true,
//       });
//       projectId = scripts[0]?.projectId || 0;
//       const filePaths = scripts
//         .map((script) => script.fileName?.trim())
//         .filter((name) => !!name)
//         .map((name) => `tests/${name}`);

//       if (filePaths.length > 0) {
//         fileArgs = filePaths.join(" ");
//       }
//     }
//     const testCommand = `npx playwright test ${fileArgs}`;
//     console.log("▶️ Running:", testCommand);
//     try {
//       const { stdout: testOutput } = await execAsync(testCommand, {
//         cwd: testFolder,
//       });
//       console.log("✅ Test output:\n", testOutput);
//     } catch (err: any) {
//       console.error("❌ Test run error:", err);
//     }

//     const summaryPath = `${testFolder}/dist/playwright/summary.json`;
//     if (fs.existsSync(summaryPath)) {
//       const summary = JSON.parse(fs.readFileSync(summaryPath, "utf-8"));
//       await createPlaywrightScriptTestHistory({
//         playwrightScriptTestIds: historyIds,
//         projectId: +projectId,
//         totalTestCase: summary.total || 0,
//         passTestCase: summary.passed || 0,
//         failedTestCase: summary.failed || 0,
//         skippedTestCase: summary.skipped || 0,
//         userId: +req.user.id,
//         email: req.user.email,
//       });
//     } else {
//       console.error("❌ No summary.json found");
//     }

//     const reportDir = path.join(
//       testFolder,
//       "dist/playwright/playwright-report"
//     );
//     const zipPath = path.join(testFolder, "report.zip");
//     await zipPlaywrightReport(reportDir, zipPath);

//     const newUser = await models.Users.findOne({
//       where: { email, deletedAt: null },
//     });

//     const userEmail = await sendUIAutomationTestResult(
//       newUser,
//       `✅ UI Automation Test Report – ${new Date().toLocaleDateString()}`,
//       zipPath
//     );
//     console.log("🚀 ~ runPlaywright ~ userEmail:", userEmail);

//     return true;
//   } catch (error: any) {
//     console.error("Error running commands:", error);
//     return res.status(500).json({ error: error.stderr || error.message });
//   }
// };


export const queuerunPlaywright = async (data: any) => {
  let projectId = 0;
  const { testFolderdir, fileArgs, testFolder, historyIds, userId, email } = data;
  console.log("🚀 ~ queuerunPlaywright ~ data:", data)
  console.log(testFolderdir, "testFolderdir==>");
  await execAsync("npm install", { cwd: testFolderdir });
  const testCommand = `npx playwright test ${fileArgs}`;
  console.log("▶️ Running:", testCommand);

  try {
    console.log(testFolder, "testFolder==>");
    const { stdout } = await execAsync(testCommand, { cwd: testFolder });
    console.log("✅ Test output:\n", stdout);
  } catch (err) {
    console.error("❌ Test run error:", err);
  }

  // reports
  const summaryPath = path.join(testFolder, "dist/playwright/summary.json");
  const reportDir = path.join(testFolder, "dist/playwright/playwright-report");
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
};
