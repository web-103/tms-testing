import { Request, Response } from "express";
import { handleSuccess, handleError } from "../utils/responseHandler";

import { PaginationParams } from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";
import {
  createSearchCondition,
  generateOrderBy,
  SortOrder,
} from "../utils/helper";
import { _statuscode, CONSTANT, USERTYPES } from "../utils/constant";
import { ErrorResponse } from "../types/auth";
import models from "../models/index";
import { col, fn, Op, Sequelize, where } from "sequelize";
import { ITestSuite } from "../interfaces/testsuite";
import { commonProjectQuery } from "../services/commonQueryServices";

export const createTestSuite = async (
  req: Request<{}, {}, ITestSuite>,
  res: Response
) => {
  try {
    const { name, description, moduleId } = req.body;

    const moduleCount = await models.TestSuites.findAndCountAll({
      where: {
        moduleId: +moduleId,
        deletedAt: null,
      },
    });

    const isModuleExist = await models.Modules.findOne({
      where: {
        id: moduleId,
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
        CONSTANT.MODULE.MODULE_NOT_FOUND
      );
    }

    const userId = req.user?.id;

    const normalizedName = name.toLowerCase();

    const existingTestSuits = await models.TestSuites.findOne({
      where: {
        [Op.and]: [
          where(fn("lower", col("name")), normalizedName),
          { deletedAt: null },
          { moduleId: +moduleId },
        ],
      },
    });

    if (existingTestSuits) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        CONSTANT.TEST_SUITS.TEST_SUITS_ALREADY_EXISTS
      );
    }

    const initials = isModuleExist.project.name
      .split(" ")
      .filter((word) => word.trim().length > 0)
      .map((word) => word[0].toUpperCase())
      .join("");

    const tempName = `${initials}-TS-temp`;

    const newTestsuite = await models.TestSuites.create({
      name,
      description,
      moduleId,
      createdBy: userId,
      testsuiteIdentifier: tempName,
    });

    const finalName = `${initials}-TS-${moduleCount.count + 1}`;

    newTestsuite.testsuiteIdentifier = finalName;
    await newTestsuite.save();

    return handleSuccess(
      res,
      CONSTANT.TEST_SUITS.TEST_SUITS_CREATION_SUCCESS,
      newTestsuite,
      {},
      _statuscode.CREATED,
      "Create New Test Suits"
    );
  } catch (err: unknown) {
    console.error("Error Create Test Suite:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_CREATION_FAILED}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Create New Test Suits"
    );
  }
};

export const listTestSuite = async (
  req: Request<{}, {}, {}, PaginationParams>,
  res: Response
) => {
  try {
    const { page, size, search, sortby, sortorder, moduleId, projectId } =
      req.query;
    const { limit, offset } = getPagination(+page, +size);

    let whereCondition: {
      deletedAt: null;
      createdBy?: string;
      moduleId?: number;
    } = { deletedAt: null };

    if (moduleId) {
      whereCondition.moduleId = moduleId;
    }

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(
        search.trim(),
        [
          "name",
          "description",
          "$modules.name$",
          "$modules.description$",
          "$modules.module_identifier$",
          "$testCases.test_case_identifier$",
        ],
        true
      );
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

    if (sortByString === "testCasesCount") {
      orderby = [[Sequelize.literal('"testCasesCount"'), sortOrderString]];
    } else if (sortByString === "testsuiteIdentifier") {
      orderby = [
        [
          Sequelize.literal(
            `CAST(REGEXP_REPLACE("testsuite_identifier", '^.*-(?=[^-]*$)', '') AS INTEGER)`
          ),
          sortOrderString || SortOrder.DESC,
        ],
      ];
    } else if (sortByString === "name") {
      orderby = [["name", sortOrderString || SortOrder.DESC]];
    } else {
      orderby = await generateOrderBy({
        sortBy: sortByString,
        sortOrder: sortOrderString,
        userFields: ["first_name", "last_name", "unique_identifier"],
        modelAliasMap: {
          user: models.Users,
        },
        fallbackSortFn: async () => [["createdAt", SortOrder.DESC]],
      });
    }

    const projectAccess = await commonProjectQuery(req.user.id);

    const modules = await models.TestSuites.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["updatedAt", "deletedAt"],
        include: [
          [
            Sequelize.literal(`(
                SELECT COUNT(*)
                FROM "test_case" AS tc
                WHERE tc."test_suite_id" = "TestSuiteModel"."id"
                AND tc."deleted_at" IS NULL
              )`),
            "testCasesCount",
          ],
          "createdBy",
        ],
      },
      include: [
        {
          model: models.Users,
          as: "user",
          attributes: [
            "id",
            "first_name",
            "last_name",
            "unique_identifier",
            [
              Sequelize.literal(
                `"user"."first_name" || ' ' || "user"."last_name"`
              ),
              "fullName",
            ],
          ],
        },
        {
          model: models.Modules,
          as: "modules",
          where: {
            deletedAt: null,
            ...(projectId && { projectId }),
          },
          include: [
            {
              model: models.Projects,
              as: "project",
              where: {
                deletedAt: null,
                ...(projectId && { id: projectId }),
                ...projectAccess,
              },
              required: true,
              attributes: [],
            },
          ],
        },
        {
          model: models.TestCase,
          as: "testCases",
          where: {
            deletedAt: null,
          },
          required: false,
          separate: true,
          include: [
            {
              model: models.Users,
              as: "users",
              attributes: [
                "id",
                "first_name",
                "last_name",
                "unique_identifier",
              ],
            },
          ],
        },
      ],
      limit,
      offset,
      order: orderby,
      distinct: true,
      subQuery: false,
    });

    handleSuccess(
      res,
      CONSTANT.TEST_SUITS.TEST_SUITS_FETCH_SUCCESS,
      getPaginationData({ ...modules }, +page, limit),
      {},
      _statuscode.SUCCESS,
      "Testsuites listing"
    );
  } catch (err: any) {
    console.error("Error Listing Module Details", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get Module List"
    );
  }
};

export const listTestSuiteDropdown = async (req: Request, res: Response) => {
  try {
    const { search, moduleId, sortby, sortorder, testsuiteIdentifier } =
      req.query;

    let whereCondition: {
      deletedAt: null;
      createdBy?: string;
      moduleId?: number;
      testsuiteIdentifier?: string;
    } = { deletedAt: null };

    if (moduleId) {
      whereCondition.moduleId = Number(moduleId);
    }
    if (typeof testsuiteIdentifier === "string") {
      whereCondition.testsuiteIdentifier = testsuiteIdentifier;
    }
    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), [
        "name",
        "description",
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

    const testSuites = await models.TestSuites.findAll({
      where: whereCondition,
      attributes: {
        exclude: ["updatedAt", "deletedAt"],
        include: [
          [
            Sequelize.literal(`(
                SELECT COUNT(*)
                FROM "test_case" AS tc
                WHERE tc."test_suite_id" = "TestSuiteModel"."id"
                AND tc."deleted_at" IS NULL
              )`),
            "testCasesCount",
          ],
        ],
      },
      order: orderby,
    });

    handleSuccess(
      res,
      CONSTANT.TEST_SUITS.TEST_SUITS_FETCH_SUCCESS,
      testSuites,
      {},
      _statuscode.SUCCESS,
      "Testsuites list"
    );
  } catch (err: any) {
    console.error("Error Listing TestSuites", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get TestSuite List"
    );
  }
};

export const updateTestSuite = async (
  req: Request<{ id: string }, {}, Partial<any>>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { name, description, moduleId } = req.body;

    const projectAccessCondition = await commonProjectQuery(req.user.id);

    const testSuiteToUpdate = await models.TestSuites.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: [
        {
          model: models.Modules,
          as: "modules",
          attributes: ["id", "name"],
          required: true,
          include: [
            {
              model: models.Projects,
              as: "project",
              where: {
                deletedAt: null,
                ...projectAccessCondition,
              },
              required: true,
              attributes: [],
            },
          ],
        },
      ],
    });

    let whereCondition: {
      deletedAt: null;
      createdBy?: string;
      assignUser?: string | { [key: symbol]: string[] };
    } = { deletedAt: null };

    if (!req.user.userType) {
      return handleError(
        res,
        CONSTANT.USER.USER_TYPE_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.USER.USER_TYPE_FOUND
      );
    } else {
      if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
        whereCondition.createdBy = req.user.id;
      }
      if (req.user.userType === USERTYPES.QA) {
        whereCondition.assignUser = {
          [Op.contains]: [req.user.id],
        };
      }
    }
    if (!testSuiteToUpdate) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND
      );
    }

    // Validate new moduleId if provided
    if (moduleId && moduleId !== String(testSuiteToUpdate.moduleId)) {
      const module = await models.Modules.findOne({
        where: {
          id: moduleId,
          deletedAt: null,
        },
      });

      if (!module) {
        return handleError(
          res,
          CONSTANT.MODULE.MODULE_NOT_FOUND,
          req.body,
          {},
          _statuscode.NOT_FOUND,
          CONSTANT.MODULE.MODULE_NOT_FOUND
        );
      }

      testSuiteToUpdate.moduleId = moduleId;
    }

    // Check name uniqueness if changed
    if (name && name !== testSuiteToUpdate.name) {
      const existing = await models.TestSuites.findOne({
        where: {
          name,
          deletedAt: null,
          moduleId: testSuiteToUpdate.moduleId,
        },
      });

      if (existing && String(existing.id) !== String(id)) {
        return handleError(
          res,
          CONSTANT.TEST_SUITS.TEST_SUITS_ALREADY_EXISTS,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          CONSTANT.TEST_SUITS.TEST_SUITS_ALREADY_EXISTS
        );
      }

      testSuiteToUpdate.name = name;
    }

    // Update description
    testSuiteToUpdate.description =
      description ?? testSuiteToUpdate.description;

    // Save changes
    await testSuiteToUpdate.save();

    // Optionally include module details
    const updatedTestSuite = await models.TestSuites.findByPk(id, {
      include: [{ model: models.Modules, as: "modules" }],
    });

    const response = {
      id: updatedTestSuite?.id,
      name: updatedTestSuite?.name,
      description: updatedTestSuite?.description,
      moduleId: updatedTestSuite?.moduleId,
      createdBy: updatedTestSuite?.createdBy,
    };

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_UPDATE_SUCCESS,
      response,
      {},
      _statuscode.SUCCESS,
      "Update Test Suites"
    );
  } catch (err: any) {
    console.error("Error Updating Test Suites", err);

    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Error Updating Test Suites"
    );
  }
};

export const deleteTestSuite = async (
  req: Request<{ id: string }>,
  res: Response<{ id: string } | ErrorResponse>
) => {
  try {
    const { id } = req.params;

    const isLinkedTestCase = await models.TestCase.findOne({
      where: {
        testSuiteId: id,
        deletedAt: null,
      },
    });

    if (isLinkedTestCase) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_LINKED_TEST_CASES,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        CONSTANT.TEST_SUITS.TEST_SUITS_LINKED_TEST_CASES
      );
    }
    const projectAccessCondition = await commonProjectQuery(req.user.id);

    const testSuits = await models.TestSuites.findOne({
      where: {
        id,
        deletedAt: null,
      },
      include: [
        {
          model: models.Modules,
          as: "modules",
          attributes: ["id", "name"],
          required: true,
          include: [
            {
              model: models.Projects,
              as: "project",
              where: {
                deletedAt: null,
                ...projectAccessCondition,
              },
              required: true,
              attributes: [],
            },
          ],
        },
      ],
    });
    if (!testSuits) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND
      );
    }

    testSuits.deletedAt = new Date();
    testSuits.save();

    return handleSuccess(
      res,
      CONSTANT.TEST_SUITS.TEST_SUITS_DELETE_SUCCESS,
      { id: testSuits.id },
      {},
      _statuscode.SUCCESS,
      "Delete Test Suite"
    );
  } catch (err) {
    console.error("Error Deleting Test Suits", err);
    return handleError(
      res,
      `${CONSTANT.MODULE.MODULE_DELETE_FAILED} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Delete Test Suits"
    );
  }
};

export const getTestSuiteById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const module = await models.TestSuites.findOne({
      where: {
        id: id,
        deletedAt: null,
      },
      include: [
        {
          model: models.Modules,
          as: "modules",
          attributes: ["id", "name"],
        },
        {
          model: models.Users,
          as: "user",
          attributes: ["id", "firstName", "lastName", "email"],
        },
      ],
    });

    if (!module) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND
      );
    }

    handleSuccess(
      res,
      CONSTANT.TEST_SUITS.TEST_SUITS_FETCH_SUCCESS,
      module,
      {},
      _statuscode.SUCCESS,
      "Get Test Suite By Id"
    );
  } catch (error) {
    console.error("Error fetching Get Test Suite By Id", error);
    return handleError(
      res,
      `${CONSTANT.MODULE.MODULE_DELETE_FAILED} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.ERROR,
      "Get Test Suite By Id"
    );
  }
};
