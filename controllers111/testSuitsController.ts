import { Request, Response } from "express";
import {
  _success,
  _error,
  handleSuccess,
  handleError,
} from "../utils/responseHandler";
import { TestSuits, ITestSuits } from "../models111/TestSuites";
import { Module } from "../models111/module";
import { PaginationParams } from "../types/projects";
import { getPagination, getPaginationData } from "../utils/pagination";
import { _statuscode } from "../utils/helper";
import { CONSTANT, PROJECT } from "../utils/constant";
import { ErrorResponse } from "../types/auth";

export const createTestSuite = async (
  req: Request<{}, {}, ITestSuits>,
  res: Response
) => {
  try {
    const { name, description, moduleId } = req.body;

    const isModuleExist = await Module.findOne({
      _id: moduleId,
      deletedAt: null,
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

    const existingTestSuits = await TestSuits.findOne({
      name,
      deletedAt: null,
    }).populate("moduleId");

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

    const newModule = await (
      await TestSuits.create({
        name,
        description,
        moduleId,
        createdBy: userId,
      })
    ).populate("moduleId");

    const response = {
      id: newModule.id,
      name: newModule.name,
      description: newModule.description,
      projectId: newModule.moduleId,
      createdBy: newModule.createdBy,
    };

    return handleSuccess(
      res,
      CONSTANT.TEST_SUITS.TEST_SUITS_CREATION_SUCCESS,
      response,
      {},
      _statuscode.SUCCESS,
      "Create New Test Suits"
    );
  } catch (err: any) {
    console.error("Error Create New Test Suits", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_CREATION_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Create New Test Suits"
    );
  }
};

export const listTestSuite = async (
  req: Request<
    {},
    {},
    {},
    PaginationParams & {
      search?: string;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    }
  >,
  res: Response
) => {
  try {
    const {
      page = 1,
      size = 10,
      search = "",
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;
    const { limit, offset } = getPagination(page, size);

    const filter: any = { deletedAt: null };
    if (search) {
      filter.name = { $regex: search, $options: "i" };
    }

    const sort: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === "asc" ? 1 : -1,
    };

    // Fetch data with filter and sorting
    const [modules, totalModule] = await Promise.all([
      TestSuits.find(filter)
        .populate({
          path: "moduleId",
          populate: {
            path: "projectId",
          },
        })
        .skip(offset)
        .limit(limit)
        .sort(sort),
      TestSuits.countDocuments(filter),
    ]);

    const testSuitsResponse = modules.map((testsuite) => ({
      id: testsuite.id,
      name: testsuite.name,
      description: testsuite.description,
      moduleId: testsuite.moduleId,
      createdBy: testsuite.createdBy,
      createdAt: testsuite.createdAt,
      updatedAt: testsuite.updatedAt,
    }));

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_FETCH_SUCCESS,
      getPaginationData(
        { count: totalModule, rows: testSuitsResponse },
        +page,
        +limit
      ),
      {},
      _statuscode.SUCCESS,
      "Get Test Suits List"
    );
  } catch (err) {
    console.error("Error Listing Test Suits Details", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_FETCH_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Get Test Suits"
    );
  }
};

export const updateTestSuite = async (
  req: Request<{ id: string }, {}, Partial<ITestSuits>>,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { name, description, moduleId } = req.body;

    const testsuitsToUpdate = await TestSuits.findOne({
      _id: id,
      createdBy: req.user.id,
      deletedAt: null,
    }).populate("moduleId");

    if (!testsuitsToUpdate) {
      return handleError(
        res,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        CONSTANT.TEST_SUITS.TEST_SUITS_NOT_FOUND
      );
    }

    if (moduleId && moduleId !== testsuitsToUpdate.moduleId.toString()) {
      const module = await Module.findOne({
        _id: moduleId,
        deletedAt: null,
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

      testsuitsToUpdate.moduleId = moduleId;
    }
    await testsuitsToUpdate.populate("moduleId");

    // 3. Validate name uniqueness if changed
    if (name && name !== testsuitsToUpdate.name) {
      const existingTestSuits = await TestSuits.findOne({ name }).populate(
        "moduleId"
      );

      if (existingTestSuits && existingTestSuits.id !== id) {
        return handleError(
          res,
          CONSTANT.MODULE.MODULE_ALREADY_EXISTS,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          CONSTANT.MODULE.MODULE_ALREADY_EXISTS
        );
      }

      testsuitsToUpdate.name = name;
    }

    // 4. Assign other fields
    testsuitsToUpdate.description =
      description ?? testsuitsToUpdate.description;

    // 5. Save updates
    await testsuitsToUpdate.save();

    // 6. Prepare response
    const response = {
      id: testsuitsToUpdate.id,
      name: testsuitsToUpdate.name,
      description: testsuitsToUpdate.description,
      moduleId: testsuitsToUpdate.moduleId,
      createdBy: testsuitsToUpdate.createdBy,
    };

    return handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_UPDATE_SUCCESS,
      response,
      {},
      _statuscode.SUCCESS,
      "Update Test Suits"
    );
  } catch (err: any) {
    console.error("Error Updating Test Suits", err);

    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${CONSTANT.MODULE.MODULE_UPDATE_SUCCESS}`,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Error Updating Test Suits"
    );
  }
};

export const deleteTestSuite = async (
  req: Request<{ id: string }>,
  res: Response<{ id: string } | ErrorResponse>
) => {
  try {
    const { id } = req.params;
    const testSuits = await TestSuits.findOne({ _id: id, deletedAt: null });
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
      _statuscode.INTERNAL_SERVER_ERROR,
      "Delete Test Suits"
    );
  }
};

export const getTestSuiteById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const module = await TestSuits.findOne({
      _id: id,
      deletedAt: null,
    }).populate("moduleId");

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

    const moduleResponse = {
      id: module.id,
      name: module.name,
      description: module.description,
      moduleId: module.moduleId,
      createdBy: module.createdBy,
    };

    handleSuccess(
      res,
      CONSTANT.MODULE.MODULE_FETCH_SUCCESS,
      moduleResponse,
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
      _statuscode.INTERNAL_SERVER_ERROR,
      "Get Test Suite By Id"
    );
  }
};
