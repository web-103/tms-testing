import { Request, Response } from "express";
import { handleError, handleSuccess } from "../utils/responseHandler";
import {
  _getError,
  _statuscode,
  createSearchCondition,
  SortOrder,
} from "../utils/helper";

import models from "../models/index";
import { TestCaseRequest, UpdateTestCaseRequest } from "../types/testcase";
import { PaginationParams } from "../types/plan";
import { getPagination, getPaginationData } from "../utils/pagination";
import { CONSTANT, slugDetails } from "../utils/constant";

export const createTestCase = async (req: Request, res: Response) => {
  try {
    const body: TestCaseRequest = req.body;

    const isTestcaseExist = await models.TestCase.findOne({
      where: {
        title: body.title,
        deletedAt: null,
      }
    })

    if(isTestcaseExist){
      return handleError(
        res,
        CONSTANT.TEST_CASE.TEST_CASE_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create Test Case"
      );
    }
    const existingTestSuite = await models.TestSuites.findOne({
      where: {
        id: body.testSuiteId,
        deletedAt: null,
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

    const testSuitesCount = await models.TestCase.findAndCountAll({
      where: {
        testSuiteId: +body.testSuiteId,
        deletedAt: null,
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

    const initials = existingTestSuite.modules.project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    const tempName = `${initials}-TC-temp`;

    const testCase = await models.TestCase.create({
      ...body,
      moduleId: +existingTestSuite.modules.id,
      projectId: +existingTestSuite.modules.project.id,
      testCaseIdentifier: tempName,
      createdBy: +req.user.id,
    });

    const finalName = `${initials}-TC-${testSuitesCount.count + 1}`;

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
    const {
      search,
      page,
      size,
      sortby,
      sortorder,
      isActive,
      isCompleted,
      project,
      module,
      testSuite,
    } = req.query;

    const { limit, offset } = getPagination(page, size);

    const whereCondition: any = {
      deletedAt: null,
      "$projects.deleted_at$": null,
    };

    if (isActive !== undefined) {
      whereCondition.isActive = isActive === "true";
    }

    if (isCompleted !== undefined) {
      whereCondition.isCompleted = isCompleted === "true";
    }

    if (project) {
      whereCondition.projectId = project;
    }

    if (module) {
      whereCondition.moduleId = module;
    }

    if (testSuite) {
      whereCondition.testSuiteId = testSuite;
    }

    // const role = await models.Roles.findOne({
    //   where: {
    //     id: req.user.roleId,
    //   },
    //   attributes: ["id", "slug"],
    // });

    // if (!req.user.isAdmin) {
    //   if (role.slug === slugDetails.CLIENT_ADMIN) {
    //     whereCondition.createdBy = req.user.id;
    //   }
    // }

    if (typeof search === "string" && search !== "") {
      const searchValue = createSearchCondition(search, [
        "title",
        "description",
        "notes",
        "testCaseIdentifier",
        "$projects.name$",
        "$users.firstName$",
        "$users.email$",
      ]);
      Object.assign(whereCondition, searchValue);
    }

    const orderby: [string, SortOrder][] = [["createdAt", SortOrder.DESC]];
    if (
      typeof sortby === "string" &&
      typeof sortorder === "string" &&
      [SortOrder.ASC, SortOrder.DESC].includes(sortorder as SortOrder)
    ) {
      orderby[0] = [sortby, sortorder as SortOrder];
    }

    const testCases = await models.TestCase.findAndCountAll({
      where: whereCondition,
      attributes: { exclude: ["updatedAt", "deletedAt"] },
      include: [
        {
          model: models.Projects,
          as: "projects",
          attributes: { exclude: ["updatedAt", "deletedAt"] },
        },
        {
          model: models.Modules,
          as: "modules",
          required: false,
          attributes: { exclude: ["updatedAt", "deletedAt"] },
        },
        {
          model: models.Users,
          as: "users",
          attributes: ["email", "firstName", "lastName"],
        },
        {
          model: models.TestSuites,
          as: "testSuite",
          attributes: ["id", "name"],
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

    const testCase = await models.TestCase.findOne({
      where: {
        id,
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
              as: "modules",
              include: [
                {
                  model: models.Projects,
                  as: "project",
                  exclude: ["assignUser"],
                },
              ],
            },
          ],
        },
        {
          model: models.TestPriority,
          as: "statusPriority",
          attributes: ["id", "isActive", "slug", "value"],
        },
        {
          model: models.Tags,
          as: "tag",
          attributes: ["id", "isActive", "slug", "value"],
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
    const body: UpdateTestCaseRequest = req.body;

    const { id } = req.params;
    const userId = req.user?.id;

    const testCaseToUpdate = await models.TestCase.findOne({
      where: {
        id,
        deletedAt: null,
      },
    });

    //     let whereCondition: {
    //   deletedAt: null;
    //   createdBy?: string;
    //   assignUser?: string | { [key: symbol]: string[] };
    // } = { deletedAt: null };

    // const role = await models.Roles.findOne({
    //   where: {
    //     id: req.user.roleId,
    //   },
    //   attributes: ["id", "slug"],
    // });

    // if (!req.user.isAdmin) {
    //   if (role.slug === slugDetails.CLIENT_ADMIN) {
    //     whereCondition.createdBy = req.user.id;
    //   }
    //   if (role.slug === slugDetails.QA) {
    //     whereCondition.assignUser = {
    //       [Op.contains]: [req.user.id],
    //     };
    //   }
    // }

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

    const [affectedCount, [updatedTestCase]] = await models.TestCase.update(
      { ...body, updatedAt: new Date() },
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
