import { Request, Response } from "express";
import { Op, Sequelize } from "sequelize";
import models from "../models";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT, PROJECT, USER, USERTYPES, _statuscode } from "../utils/constant";
import {
  CollectionRequest,
  CreateCollectionResponse,
  DeleteCollectionResponse,
  GetCollectionsByProjectIdResponse,
  UpdateCollectionResponse,
} from "./../interfaces/collection";
import {
  checkEnvironmentDuplicate,
  checkProjectPermission,
  findCollection,
  findProject,
} from "./../services/commonQueryServices";
import {
  CollectionEnvironmentAttributes,
  CollectionEnvironmentRequest,
  CreateCollectionEnvironmentResponse,
  DeleteCollectionEnvironmentResponse,
  GetAllCollectionEnvironmentsResponse,
  GetSingleCollectionEnvironmentResponse,
} from "./../interfaces/collectionEnvironment";
import {
  createSearchCondition,
  getClient,
  isAccessibleRoute,
} from "../utils/helper";
import { ErrorResponse } from "types/auth";
import { _upload } from "./../utils/fileUpload";
import { createApiRunnerHistory } from "./apiRunnerHistoryController";
import { sendAPITestReport } from "../services/emailService";
import { mailsSubject } from "../services/emailTemplate";

export const validateCollectionLimit = async (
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

  if (req.user.userType === USERTYPES.ADMIN) {
    clientId = await getClient(req);
  }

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
  const collectionLimit = accessModules?.APIRunner?.Collection ?? 0;

  const checkCollectionCount = await models.Collections.count({
    where: {
      deletedAt: null,
      createdBy: { [Op.in]: userIds },
    },
  });

  if (
    checkCollectionCount >= collectionLimit &&
    collectionLimit !== "unlimited"
  ) {
    handleError(
      res,
      `According to your current plan, you can add a maximum of ${collectionLimit} collections. Please upgrade your plan to add more collections.`,
      req.body,
      {},
      _statuscode.BAD_REQUEST,
      "Create Collection"
    );
    return { exceeded: true };
  }

  return { exceeded: false };
};

export const createCollection = async (
  req: Request<{}, {}, CollectionRequest>,
  res: Response<CreateCollectionResponse | ErrorResponse>
) => {
  try {
    const { name, projectId } = req.body;
    const userId = req.user.id;

    if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
      const { exceeded } = await validateCollectionLimit(+userId, req, res);
      if (exceeded) return;
    } else if (
      req.user.userType === USERTYPES.QA ||
      req.user.userType === USERTYPES.ADMIN
    ) {
      const loggedInUser = await models.Users.findByPk(+userId, {});
      const { exceeded } = await validateCollectionLimit(
        +loggedInUser.clientId,
        req,
        res
      );
      if (exceeded) return;
    }

    let project = await models.Projects.findOne({
      where: {
        id: projectId,
        deletedAt: null,
      },
    });

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Project not found"
      );
    }

    // Check for existing collection with the same name
    const existing = await findCollection(+projectId, name, userId);

    if (existing) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Collection already exists"
      );
    }

    // Create the collection
    const newCollection = await models.Collections.create({
      name,
      projectId: +projectId,
      createdBy: userId,
      createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
    });

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_CREATION_SUCCESS,
      newCollection,
      {},
      _statuscode.CREATED,
      "Create New Collection"
    );
  } catch (err: any) {
    console.error("Error creating collection:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Create New Collection`,
      req.body,
      {},
      _statuscode.ERROR,
      "Create New Collection"
    );
  }
};

export const updateCollection = async (
  req: Request<{ collectionId: string }, {}, CollectionRequest>,
  res: Response<UpdateCollectionResponse | ErrorResponse>
) => {
  try {
    const { name, projectId } = req.body;
    const { collectionId } = req.params;
    const userId = req.user.id;

    // Check if project exists
    const project = await findProject(projectId);

    if (!project) {
      return handleError(
        res,
        PROJECT.PROJECT_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Project not found"
      );
    }

    // Check for existing collection with the same name
    const existing = await await models.Collections.findOne({
      where: {
        id: { [Op.ne]: +collectionId },
        name,
        createdBy: userId,
        projectId: +projectId,
        deletedAt: null,
      },
    });

    if (existing) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Collection already exists"
      );
    }

    // Create the collection
    const [affectedRows, [updatedCollection]] = await models.Collections.update(
      { name },
      {
        where: {
          id: +collectionId,
          deletedAt: null,
        },
        returning: true,
      }
    );

    if (affectedRows === 0) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_NOT_FOUND_OR_UPDATE,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Failed"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_UPDATE_SUCCESS,
      updatedCollection,
      {},
      _statuscode.SUCCESS,
      "Update New Collection"
    );
  } catch (err: any) {
    console.error("Error creating collection:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Update New Collection`,
      req.body,
      {},
      _statuscode.ERROR,
      "Update New Collection"
    );
  }
};

export const deleteCollection = async (
  req: Request<{ collectionId: string }, {}, CollectionRequest>,
  res: Response<DeleteCollectionResponse | ErrorResponse>
) => {
  try {
    const { collectionId } = req.params;

    // Check for existing collection with the same name
    const existing = await await models.Collections.findOne({
      where: {
        id: +collectionId,
        deletedAt: null,
      },
    });

    if (!existing) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_NOT_FOUND,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Collection not found"
      );
    }

    // Create the collection
    const [affectedRows, [updatedCollection]] = await models.Collections.update(
      { deletedAt: new Date() },
      {
        where: {
          id: +collectionId,
          deletedAt: null,
        },
        returning: true,
      }
    );

    if (affectedRows === 0) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_NOT_FOUND_OR_UPDATE,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Failed"
      );
    }

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_DELETE_SUCCESS,
      updatedCollection,
      {},
      _statuscode.SUCCESS,
      "Delete Collection"
    );
  } catch (err: any) {
    console.error("Error deleting collection:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Delete Collection`,
      req.body,
      {},
      _statuscode.ERROR,
      "Delete Collection"
    );
  }
};

export const getCollectionsByProjectId = async (
  req: Request<{ projectId: string }, {}, {}, { search?: string }>,
  res: Response<GetCollectionsByProjectIdResponse | ErrorResponse>
) => {
  try {
    const { projectId } = req.params;
    const { search } = req.query;
    const userId = req.user.id;

    if (!projectId) {
      return handleError(
        res,
        PROJECT.PROJECT_ID_REQUIRED,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Project ID is required"
      );
    }

    const isAccess = await isAccessibleRoute(req.user, projectId);

    if (!isAccess) {
      return handleError(
        res,
       USER.USER_NOT_HAVE_ACCESS_PROJECT,
        req.body,
        {},
        _statuscode.FORBIDDEN,
        "Get Dashboard Project Counts"
      );
    }

    let whereCondition: any = {
      projectId: +projectId,
      deletedAt: null,
    };

    if (typeof search === "string" && search.trim() !== "") {
      const searchValue = createSearchCondition(search.trim(), ["name"]);
      whereCondition = {
        ...whereCondition,
        ...searchValue,
      };
    }

    const collections = await models.Collections.findAll({
      where: whereCondition,
      include: [
        {
          model: models.ApiRequest, // Replace with your actual model name
          where: { deletedAt: null, isSave: true }, // Optional: filter related records
          required: false, // LEFT JOIN (true for INNER JOIN)
        },
        {
          model: models.ApiRunnerConnection, // Replace with your actual model name
          where: { deletedAt: null, projectId: +projectId, userId: +userId }, // Optional: filter related records
          as: "apiConnections",
          required: false, // LEFT JOIN (true for INNER JOIN)
        },
      ],
      order: [["name", "ASC"]],
    });

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_FETCH_SUCCESS,
      collections,
      {},
      _statuscode.SUCCESS,
      "Fetched collections successfully"
    );
  } catch (error) {
    console.error("Error fetching collections", error);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Fetch Collections`,
      {},
      {},
      _statuscode.ERROR,
      "Fetch Collections"
    );
  }
};

export const getCollectionDetails = async (req: Request, res: Response) => {
  try {
    const { collectionId } = req.params;

    if (!collectionId) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_ID_REQUIRED,
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Collection ID is required"
      );
    }

    const collections = await models.Collections.findOne({
      where: {
        id: +collectionId,
        deletedAt: null,
      },
      include: [
        {
          model: models.ApiRequest,
          where: {
            deletedAt: null,
            isSave: true,
          },
        },
      ],

      order: [["name", "ASC"]],
    });

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_FETCH_SUCCESS,
      collections,
      {},
      _statuscode.SUCCESS,
      "Fetched collections successfully"
    );
  } catch (error) {
    console.error("Error fetching collections", error);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Fetch Collections`,
      {},
      {},
      _statuscode.ERROR,
      "Fetch Collections"
    );
  }
};
export const createCollectionEnvironment = async (
  req: Request<{}, {}, CollectionEnvironmentRequest>,
  res: Response<CreateCollectionEnvironmentResponse | ErrorResponse>
) => {
  const action = "Create New Collection Environment";
  try {
    const { name, projectId, keyValues } = req.body;
    const userId = req.user.id;

    await checkProjectPermission(
      projectId,
      req.user as any,
      action,
      res as any
    );
    if (res.headersSent) return;

    await checkEnvironmentDuplicate(
      projectId,
      name,
      undefined,
      action,
      res as any
    );
    if (res.headersSent) return;

    const newEnvironment = await models.CollectionEnvironment.create({
      name,
      keyValues: keyValues || [],
      projectId,
      createdBy: userId,
      createdAt: Sequelize.literal("CURRENT_TIMESTAMP"),
      updatedAt: Sequelize.literal("CURRENT_TIMESTAMP"),
    });

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_ENVIRONMENT_CREATE_SUCCESS,
      newEnvironment,
      {},
      _statuscode.CREATED,
      action
    );
  } catch (err: any) {
    console.error("Error creating collection environment:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - ${action}`,
      req.body,
      { error: err.message },
      _statuscode.ERROR,
      action
    );
  }
};

export const updateCollectionEnvironment = async (
  req: Request<{ id: string }, {}, CollectionEnvironmentRequest>,
  res: Response<CreateCollectionEnvironmentResponse | ErrorResponse>
) => {
  try {
    const action = "Update Collection Environment";
    const { name, projectId, keyValues } = req.body;
    const environmentId = parseInt(req.params.id, 10);
    if (isNaN(environmentId)) {
      return handleError(
        res,
        "Invalid environment ID",
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Update Collection Environment"
      );
    }
    const environment = await models.CollectionEnvironment.findOne({
      where: { id: environmentId, deletedAt: null },
    });

    if (!environment) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_ENVIRONMENT_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Collection Environment"
      );
    }
    if (projectId) {
      await checkProjectPermission(
        projectId,
        req.user as any,
        action,
        res as any
      );
    }
    if (name && projectId) {
      await checkEnvironmentDuplicate(
        projectId,
        name,
        environmentId,
        action,
        res as any
      );
    }

    const updateData: Partial<CollectionEnvironmentAttributes> = {};
    if (name) updateData.name = name;
    if (keyValues !== undefined) updateData.keyValues = keyValues;
    updateData.updatedAt = Sequelize.literal("CURRENT_TIMESTAMP") as any;

    // Update the environment
    await models.CollectionEnvironment.update(updateData, {
      where: { id: environmentId, deletedAt: null },
    });

    // Fetch updated record
    const updatedEnvironment = await models.CollectionEnvironment.findOne({
      where: { id: environmentId },
    });

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_ENVIRONMENT_UPDATE_SUCCESS,
      updatedEnvironment,
      {},
      _statuscode.SUCCESS,
      "Update Collection Environment"
    );
  } catch (err: any) {
    console.error("Error creating collection environment:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Create New Collection Environment`,
      req.body,
      { error: err.message },
      _statuscode.ERROR,
      "Create New Collection Environment"
    );
  }
};

export const deleteCollectionEnvironment = async (
  req: Request<{ id: string }, {}>,
  res: Response<DeleteCollectionEnvironmentResponse | ErrorResponse>
) => {
  const action = "Delete Collection Environment";
  try {
    const environmentId = parseInt(req.params.id, 10);
    if (isNaN(environmentId)) {
      return handleError(
        res,
        "Invalid environment ID",
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Delete Collection Environment"
      );
    }
    const environment = await models.CollectionEnvironment.findOne({
      where: { id: environmentId, deletedAt: null },
    });

    if (!environment) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_NOT_FOUND,
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Update Collection Environment"
      );
    }
    const project = await checkProjectPermission(
      environment.projectId,
      req.user as any,
      action,
      res as any
    );
    if (!project) return;

    // Check for existing collection with the same name
    await models.CollectionEnvironment.update(
      { deletedAt: new Date() },
      { where: { id: environmentId } }
    );

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_ENVIRONMENT_DELETE_SUCCESS,
      { id: environmentId },
      {},
      _statuscode.SUCCESS,
      "Delete Collection Environment"
    );
  } catch (err: any) {
    console.error("Error deleting collection environment:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Delete Collection Environment`,
      {},
      { error: err.message },
      _statuscode.ERROR,
      "Delete Collection Environment"
    );
  }
};

export const getAllCollectionEnvironments = async (
  req: Request<{ projectId: string }, {}>,
  res: Response<GetAllCollectionEnvironmentsResponse | ErrorResponse>
) => {
  try {
    const action = "Get All Collection Environments";
    const projectId = parseInt(req.params.projectId, 10);
    if (isNaN(projectId)) {
      return handleError(
        res,
        "Invalid Project ID",
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Get Collection Environment"
      );
    }
    const project = await checkProjectPermission(
      projectId,
      req.user as any,
      action,
      res as any
    );
    if (!project) return;

    const environments = await models.CollectionEnvironment.findAll({
      where: {
        projectId: projectId,
        deletedAt: null,
      },
      attributes: ["id", "name", "keyValues"],
    });

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_ENVIRONMENT_RETRIEVE_SUCCESS,
      environments,
      {},
      _statuscode.SUCCESS,
      "Get All Collection Environments"
    );
  } catch (err: any) {
    console.error("Error retrieving collection environments:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Get All Collection Environments`,
      req.query,
      { error: err.message },
      _statuscode.ERROR,
      "Get All Collection Environments"
    );
  }
};

export const getSingleCollectionEnvironment = async (
  req: Request<{ id: string }, {}>,
  res: Response<GetSingleCollectionEnvironmentResponse | ErrorResponse>
) => {
  try {
    const action = "Get Single Collection Environment";
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return handleError(
        res,
        "Invalid Environment ID",
        {},
        {},
        _statuscode.BAD_REQUEST,
        "Get Collection Environment"
      );
    }
    const environment = await models.CollectionEnvironment.findOne({
      where: { id, deletedAt: null },
      attributes: [
        "id",
        "name",
        "keyValues",
        "projectId",
        "createdBy",
        "createdAt",
        "updatedAt",
      ],
    });

    if (!environment) {
      return handleError(
        res,
        CONSTANT.COLLECTION.COLLECTION_ENVIRONMENT_NOT_FOUND,
        req.params,
        {},
        _statuscode.NOT_FOUND,
        "Get Single Collection Environment"
      );
    }

    const project = await checkProjectPermission(
      environment.projectId,
      req.user as any,
      action,
      res as any
    );
    if (!project) return;

    return handleSuccess(
      res,
      CONSTANT.COLLECTION.COLLECTION_ENVIRONMENT_RETRIEVE_SUCCESS,
      environment,
      {},
      _statuscode.SUCCESS,
      "Get Single Collection Environment"
    );
  } catch (err: any) {
    console.error("Error retrieving collection environments:", err);
    return handleError(
      res,
      `${CONSTANT.INTERNAL_SERVER_ERROR} - Get All Collection Environments`,
      req.query,
      { error: err.message },
      _statuscode.ERROR,
      "Get All Collection Environments"
    );
  }
};

export const getFiles = async (req: Request, res: Response) => {
  try {
    const files = req.files?.attachments;

    console.log("Request body:", req.body);
    console.log("Files received:", files);

    const result = await _upload(files);
    console.log("🚀 ~ getFiles ~ attachmentUrls:", result);

    const { total, pass, failed, skip, projectId, email } = req.body;

    await sendAPITestReport(
      {
        email: email,
      },
      "API Test Run Report",
      result.rese
    );

    const decodedProjectId = atob(projectId);

    const user = await models.Users.findOne({
      where: { email: email },
    });

    const apiRunnerHistory = await createApiRunnerHistory({
      projectId: parseInt(decodedProjectId),
      totalTestCase: parseInt(total) || 0,
      passTestCase: parseInt(pass) || 0,
      failedTestCase: parseInt(failed) || 0,
      skippedTestCase: parseInt(skip) || 0,
      userId: user?.id || null,
      filePath: result.rese || null,
      email: email,
    });

    return handleSuccess(
      res,
      "Files uploaded and API test results saved successfully",
      {
        uploadResult: result,
        apiRunnerHistory: apiRunnerHistory,
      },
      {},
      _statuscode.SUCCESS,
      "Get Files"
    );
  } catch (error) {
    console.error("Error in getFiles:", error);
    return handleError(
      res,
      "Error processing files and saving API test results",
      req.body,
      { error: error instanceof Error ? error.message : String(error) },
      _statuscode.ERROR,
      "Get Files"
    );
  }
};
