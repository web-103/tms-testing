import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";

import models from "../models/index";
import { testCaseRequest, updateTestCaseRequest } from "../types/testcase";
import { PaginationParams } from "../types/plan";
import { getPagination, getPaginationData } from "../utils/pagination";
import { CONSTANT } from "../utils/constant";

export const createTestCase = async (req: Request, res: Response) => {
  try {
    const body: testCaseRequest = req.body;
    const userId = req.user?.id;

    const existingTestSuite = await models.TestSuites.findOne({
      where: {
        id: body.testSuiteId,
        deletedAt: null,
        createdBy: userId,
      },
      include: [
        {
          model: models.Modules,
          as: "modules",
          include: [
            {
              model: models.Projects,
              as: "project",
            },
          ],
        },
      ],
    });

    if (!existingTestSuite) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Create Test Case"
      );
    }

    const tempName = `${
      existingTestSuite.modules.project.name.split(" ")[0]
    }-TC-temp`;

    const testCase = await models.TestCase.create({
      ...body,
      moduleId: +existingTestSuite.modules.id,
      projectId: +existingTestSuite.modules.project.id,
      testCaseIdentifier: tempName,
      createdBy: +req.user.id,
    });

    const finalName = ` ${
      existingTestSuite.modules.project.name.split(" ")[0]
    }-TC-${testCase.id}`;
    testCase.testCaseIdentifier = finalName;
    await testCase.save();

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_CREATION_SUCCESS,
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

    let whereCondition: any = {
      deletedAt: null,
      "$projects.deleted_at$": null,
    };

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "title",
        "description",
        "notes",
        "testCaseIdentifier",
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
      CONSTANT.TEST_CASE.TEST_CASES_FETCH_SUCCESS,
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
    const { id } = req.params;
    const userId = req.user?.id;

    const testCase = await models.TestCase.findOne({
      where: {
        id,
        createdBy: +userId,
        deletedAt: null,
      },
      include: [
        {
          model: models.TestSuites,
          as: "testSuite",
          where: { deletedAt: null },
          include: [
            {
              model: models.Modules,
              as: "module",
              include: [
                {
                  model: models.Projects,
                  as: "project",
                },
              ],
            },
          ],
        },
      ],
    });

    if (!testCase) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "View Test Case"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_FETCH_SUCCESS,
      testCase,
      {},
      _statuscode.SUCCESS,
      "View Test Case"
    );
  } catch (error) {
    console.error("Error in getting Test Case by id:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "View Test Case"
    );
  }
};

export const updateTestCase = async (req: Request, res: Response) => {
  try {
    const body: updateTestCaseRequest = req.body;

    const { id } = req.params;
    const userId = req.user?.id;

    const testCaseToUpdate = await models.TestCase.findOne({
      where: {
        id,
        createdBy: +userId,
        deletedAt: null,
      },
    });

    if (!testCaseToUpdate) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Test Case"
      );
    }

    if (body.testSuiteId !== undefined) {
      const existingTestSuite = await models.TestSuites.findOne({
        where: {
          id: body.testSuiteId,
          deletedAt: null,
          createdBy: userId,
        },
      });

      if (!existingTestSuite) {
        return handleError(
          res,
          CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
          req.body,
          {},
          _statuscode.NOT_FOUND,
          "Create Test Case"
        );
      }
    }

    // if (body.moduleId !== undefined && body.projectId) {
    //   const module = await models.Modules.findOne({
    //     where: {
    //       id: body.moduleId,
    //       createdBy: +userId,
    //       deletedAt: null,
    //       projectId: body.projectId,
    //     },
    //   });

    //   if (!module) {
    //     return handleError(
    //       res,
    //       "Module or Project not found.",
    //       req.body,
    //       {},
    //       _statuscode.SERVER_ERROR,
    //       "Update Test Case"
    //     );
    //   }
    // } else if (body.moduleId !== undefined) {
    //   const module = await models.Modules.findOne({
    //     where: {
    //       id: body.moduleId,
    //       deletedAt: null,
    //       projectId: testCaseToUpdate.projectId,
    //     },
    //   });

    //   if (!module) {
    //     return handleError(
    //       res,
    //       "Module does not exist in existing project.",
    //       req.body,
    //       {},
    //       _statuscode.SERVER_ERROR,
    //       "Update Test Case"
    //     );
    //   }
    // }

    const [affectedCount, [updatedTestCase]] = await models.TestCase.update(
      body,
      {
        where: { id: +id, deletedAt: null },
        returning: true,
      }
    );

    if (affectedCount === 0) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        body,
        {},
        _statuscode.NOT_FOUND,
        "Update Test Case"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_UPDATE_SUCCESS,
      updatedTestCase,
      {},
      _statuscode.SUCCESS,
      "Update Test Case"
    );
  } catch (error) {
    console.error("Error in Create Test Case:", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Update Test Case"
    );
  }
};

export const deleteTestCase = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const testCase = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    if (!testCase) {
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_NOT_FOUND,
        {},
        {},
        _statuscode.NOT_FOUND,
        "Delete Test Case"
      );
    }

    await models.TestCase.update(
      {
        deletedAt: new Date(),
      },
      {
        where: { id: +id },
      }
    );

    return handleSuccess(
      res,
      CONSTANT.TEST_CASE.TEST_CASE_DELETE_SUCCESS,
      { id: testCase.id },
      {},
      _statuscode.SUCCESS,
      "Delete Test Case"
    );
  } catch (error) {
    console.error("Error Deleting Test Case", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Delete Test Case"
    );
  }
};
