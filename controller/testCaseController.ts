import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode } from "../utils/helper";

import models from "../models/index";
import { testCaseRequest } from "../types/testcase";
import { PaginationParams } from "../types/plan";

export const createTestCase = async (req: Request, res: Response) => {
  try {
    const body: testCaseRequest = req.body;

    const testCase = await models.TestCase.create({
      ...body,
      createdBy: +req.user.id,
    });

    return handleSuccess(
      res,
      "Test Case created successfully",
      testCase,
      {},
      _statuscode.SUCCESS,
      "Create Test Case"
    );
  } catch (error) {
    console.error("Error in Create Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Test Case"
    );
  }
};

export const listTestCases = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {};
