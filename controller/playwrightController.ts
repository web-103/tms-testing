import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH } from "../utils/constant";
import { _statuscode, createSearchCondition, SortOrder } from "../utils/helper";
import { exec } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";
import models from "../models/index";
import { getPagination, getPaginationData } from "../utils/pagination";

const execAsync = promisify(exec);

export const createPlaywrightReport = async (req: Request, res: Response) => {
  try {
    const folder = path.resolve(__dirname, "../playwright");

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
        data: `${process.env.FRONTED_BASE_URL}/playwright-report`,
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

export const addPlaywrightData = async (req: Request, res: Response) => {
  try {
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
      `../playwright/playwright.config.ts`
    );
    const targetConfig = path.resolve(folder, `playwright.config.ts`);

    fs.copyFileSync(sourceConfig, targetConfig);

    const randomString = Math.random().toString(36).substring(2, 8);
    const specFileName = `${randomString}.spec.ts`;
    const specFilePath = path.resolve(subFolder, specFileName);

    const specContent = JSON.parse(body.content);

    fs.writeFileSync(specFilePath, specContent.trim());

    console.log("hihjijiljljlk ", body);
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
      createdBy: req.user.id,
    };

    if (projectId) {
      whereCondition = {
        ...whereCondition,
        projectId: atob(projectId as any),
      };
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "fileName",
        "language",
        "title",
        "filePath",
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

    const playwrightData = await models.PlaywrightScript.findOne({
      where: {
        id: id,
        deletedAt: null,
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
