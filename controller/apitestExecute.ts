import { Request, Response } from "express";
import { createTestRunnerTestCase, TestRunnerRequest, UpdateTestCaseStatusRequest } from "./../interfaces/testRunner";
import { Sequelize } from "sequelize";
import { CONSTANT } from "./../utils/constant";
import { _statuscode } from "./../utils/helper";
import { handleError, handleSuccess } from "./../utils/responseHandler";
import models from "./../models"

export const createTestRunner = async (
    req: Request<{}, {}, TestRunnerRequest>,
    res: Response
) => {
    try {
        const { name, projectId, clientId } = req.body;
        const userId = req.user.id;

        // Check if project exists
        const project = await models.Projects.findOne({
            where: {
                id: projectId,
                deletedAt: null,
            },
        });

        const client = await models.Users.findOne({
            where: {
                id: clientId,
                deletedAt: null,
            },
        });

        if (!project && !client) {
            return handleError(
                res,
                "Project Or Client not found",
                req.body,
                {},
                _statuscode.BAD_REQUEST,
                "Project Or Client not found"
            );
        }

        // Check for existing collection with the same name
        const existing = await models.TestRunner.findOne({
            where: {
                name,
                projectId,
                clientId,
                deletedAt: null,
            },
        });

        if (existing) {
            return handleError(
                res,
                "Test Runner with the same name already exists",
                req.body,
                {},
                _statuscode.BAD_REQUEST,
                "Test Runner already exists"
            );
        }

        // Create the collection
        const newCollection = await models.TestRunner.create({
            name,
            projectId: projectId,
            clientId: clientId,
            createdBy: userId,
            createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
            updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
        });

        return handleSuccess(
            res,
            "Test Runner created successfully",
            newCollection,
            {},
            _statuscode.CREATED,
            "Test Runner New Collection"
        );
    } catch (err: any) {
        console.error("Error creating collection:", err);
        return handleError(
            res,
            `${CONSTANT.INTERNAL_SERVER_ERROR} - Create New Test Runner`,
            req.body,
            {},
            _statuscode.ERROR,
            "Create New Test Runner"
        );
    }
};

export const getTestRunners = async (
    req: Request<{}, {}, { projectId: number; clientId: number }>,
    res: Response
) => {
    try {
        const { projectId, clientId } = req.query;

        if (!projectId || !clientId) {
            return handleError(
                res,
                "Missing required query parameters: projectId and clientId",
                req.query,
                {},
                _statuscode.BAD_REQUEST,
                "Missing Query Parameters"
            );
        }

        const testRunners = await models.TestRunner.findAll({
            where: {
                projectId: +projectId,
                clientId: +clientId,
                deletedAt: null,
            },
            order: [['name', 'ASC']],
        });

        return handleSuccess(
            res,
            "Test runners fetched successfully",
            testRunners,
            {},
            _statuscode.SUCCESS,
            "Get Test Runners"
        );
    } catch (err: any) {
        console.error("Error fetching test runners:", err);
        return handleError(
            res,
            `${CONSTANT.INTERNAL_SERVER_ERROR} - Get Test Runners`,
            req.query,
            {},
            _statuscode.ERROR,
            "Get Test Runners"
        );
    }
};

export const assignTestRunnerTestCases = async (
    req: Request<{}, {}, createTestRunnerTestCase>,
    res: Response
) => {
    try {
        const { testRunnerId, testCaseId } = req.body;
        const userId = req.user.id;
        // Validate input
        if (!testRunnerId || !testCaseId) {
            return handleError(
                res,
                "Invalid input: testRunnerId and testCaseIds are required",
                req.body,
                {},
                _statuscode.BAD_REQUEST,
                "Invalid Input"
            );
        }

        // Check if test runner exists
        const testRunner = await models.TestRunner.findOne({
            where: { id: testRunnerId, deletedAt: null },
        });

        if (!testRunner) {
            return handleError(
                res,
                "Test runner not found",
                req.body,
                {},
                _statuscode.NOT_FOUND,
                "Test Runner Not Found"
            );
        }

        const testCases = await models.TestCase.findOne({
            where: { id: testCaseId, deletedAt: null },
        });

        if (!testCases) {
            return handleError(
                res,
                "Test Cases not found",
                req.body,
                {},
                _statuscode.NOT_FOUND,
                "Test Cases Not Found"
            );
        }

        const newCollection = await models.TestRunnerTestCase.create({
            testCaseId,
            testRunnerId,
            createdBy: userId,
            createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
            updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
        });

        return handleSuccess(
            res,
            "Test cases assigned successfully",
            newCollection,
            {},
            _statuscode.CREATED,
            "Assign Test Cases"
        );
    } catch (err: any) {
        console.error("Error assigning test cases:", err);
        return handleError(
            res,
            `${CONSTANT.INTERNAL_SERVER_ERROR} - Assign Test Cases`,
            req.body,
            {},
            _statuscode.ERROR,
            "Assign Test Cases"
        );
    }
};

export const getTestRunnerWithTestCases = async (
    req: Request<{ testRunnerId: string }>,
    res: Response
) => {
    try {
        const testRunnerId = +req.params.testRunnerId;

        const existing = await models.TestRunner.findOne({
            where: {
                id: testRunnerId,
                deletedAt: null,
            },
        });

        if (!existing) {
            return handleError(
                res,
                "Test Runner is not found",
                req.body,
                {},
                _statuscode.BAD_REQUEST,
                "Test Runner is not found"
            );
        }
        // Fetch the test runner and include its test cases
        const testRunner = await models.TestRunnerTestCase.findAll({
            where: { testRunnerId, deletedAt: null },
            include: [
                {
                    model: await models.TestCase,
                    attributes: ['id', 'testCaseIdentifier'],
                },
            ],
        });

        if (!testRunner) {
            return handleError(
                res,
                "Test Runner not found",
                req.params,
                {},
                _statuscode.NOT_FOUND,
                "Test Runner Not Found"
            );
        }

        return handleSuccess(
            res,
            "Test Runner with test cases fetched successfully",
            testRunner,
            {},
            _statuscode.SUCCESS,
            "Get Test Runner Details"
        );
    } catch (err: any) {
        console.error("Error fetching test runner with test cases:", err);
        return handleError(
            res,
            `${CONSTANT.INTERNAL_SERVER_ERROR} - Get Test Runner Details`,
            req.params,
            {},
            _statuscode.ERROR,
            "Get Test Runner Details"
        );
    }
};

export const updateTestCaseStatus = async (
    req: Request<{}, {}, UpdateTestCaseStatusRequest>,
    res: Response
) => {
    try {
        const { id, status } = req.body;

        if (!id || !['Published', 'Pass', 'Fail'].includes(status)) {
            return handleError(
                res,
                'Invalid request: Provide valid id and status',
                req.body,
                {},
                _statuscode.BAD_REQUEST,
                'Invalid Input'
            );
        }

        const record = await models.TestRunnerTestCase.findOne({
            where: {
                id,
                deletedAt: null,
            },
        });

        if (!record) {
            return handleError(
                res,
                'TestRunnerTestCase record not found',
                req.body,
                {},
                _statuscode.NOT_FOUND,
                'Record Not Found'
            );
        }

        await record.update({
            testCaseStatus: status,
            updatedAt: new Date(),
        });

        return handleSuccess(
            res,
            'Test case status updated successfully',
            record,
            {},
            _statuscode.SUCCESS,
            'Update Test Case Status'
        );
    } catch (err: any) {
        console.error('Error updating test case status:', err);
        return handleError(
            res,
            `${CONSTANT.INTERNAL_SERVER_ERROR} - Update Test Case Status`,
            req.body,
            {},
            _statuscode.ERROR,
            'Update Test Case Status'
        );
    }
};

