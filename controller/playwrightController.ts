import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { AUTH } from "../utils/constant";
import { _statuscode } from "../utils/helper";
import { exec } from "child_process";
import * as fs from "fs";
import * as path from "path";
import { promisify } from "util";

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
    const folder = path.resolve(__dirname, `../playwright/${body.projectName}`);

    console.log("Resolved folder:", folder);
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
    }

    console.log("Playwright data ", body);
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
