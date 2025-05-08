import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";

import models from "../models/index";
import { testCaseRequest } from "../types/testcase";
import { PaginationParams } from "../types/plan";
import { getPagination, getPaginationData } from "../utils/pagination";
import { CONSTANT } from "../utils/constant";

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
) => {
  try {
    const { search, page, size, sortby, sortorder } = req.query;
    const { limit, offset } = getPagination(page, size);

    // Base filters
    let whereCondition: any = {
      deletedAt: null,
      "$projects.deleted_at$": null,
    };

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "title",
        "description",
        "notes",
        "$projects.name$",
        "$users.firstName$",
        "$users.email$",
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

    let orderby: [string, SortOrder][] = [["createdAt", SortOrder.DESC]];

    if (sortByString && sortOrderString) {
      orderby = [[sortByString, sortOrderString]];
    }

    const testCases = await models.TestCase.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["updatedAt", "deletedAt"],
      },
      include: [
        {
          model: models.Projects,
          as: "projects",
          attributes: {
            exclude: ["updatedAt", "deletedAt"],
          },
        },
        {
          model: models.Modules,
          as: "modules",
          required: false,
          attributes: {
            exclude: ["updatedAt", "deletedAt"],
          },
        },
        {
          model: models.Users,
          as: "users",
          attributes: ["email", "firstName", "lastName"],
        },
      ],
      limit,
      offset,
      order: orderby,
      distinct: true,
    });
    handleSuccess(
      res,
      CONSTANT.PLAN.PLAN_FETCH_SUCCESS,
      getPaginationData({ ...testCases }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "List All Test Cases"
    );
  } catch (error) {
    console.error("Error in listing Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Test Cases"
    );
  }
};

export const viewTestCase = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  try {
  } catch (error) {
    console.error("Error in getting Test Case by id:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "List Test Cases"
    );
  }
};
