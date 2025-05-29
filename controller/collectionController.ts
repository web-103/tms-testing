import { Request, Response } from "express";
import { Op, Sequelize } from "sequelize";
import models from "../models";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { CONSTANT, USERTYPES, _statuscode } from "../utils/constant";
import { CollectionRequest } from "./../interfaces/collection";
import { findCollection, findProject } from "./../services/commonQueryServices";

export const createCollection = async (
    req: Request<{}, {}, CollectionRequest>,
    res: Response
) => {
    try {
        const { name, projectId } = req.body;
        const userId = req.user.id;

        let project;
        if (req.user.userType === USERTYPES.QA) {
          project = await models.Projects.findOne({
            where: {
              id: projectId,
              deletedAt: null,
              assignUser: {
                [Op.contains]: [userId],
              },
            },
          });
        } else if (req.user.userType === USERTYPES.CLIENT_ADMIN) {
          project = await models.Projects.findOne({
            where: {
              id: projectId,
              deletedAt: null,
              createdBy: userId,
            },
          });
        } else {
          return handleError(
            res,
            "UNAUTHORIZED_ACCESS",
            {},
            {},
            _statuscode.UNAUTHORISED,
            "You are not authorized to access this project."
          );
        }
        if (!project) {
            return handleError(
                res,
                "Project not found",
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
                "Collection with the same name already exists",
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
            "Collection created successfully",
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
    res: Response
) => {
    try {
        const { name, projectId } = req.body;
        const { collectionId } = req.params;
        const userId = req.user.id;

        // Check if project exists
        const project = await findProject(projectId, userId);

        if (!project) {
            return handleError(
                res,
                "Project not found",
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
                deletedAt: null
            },
        });;

        if (existing) {
            return handleError(
                res,
                "Collection with the same name already exists",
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
                    deletedAt: null
                },
                returning: true,
            }
        );

        if (affectedRows === 0) {
            return handleError(
                res,
                "Collection not found or not updated",
                req.body,
                {},
                _statuscode.NOT_FOUND,
                "Update Failed"
            );
        }

        return handleSuccess(
            res,
            "Collection update successfully",
            updatedCollection,
            {},
            _statuscode.CREATED,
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
    res: Response
) => {
    try {
        const { collectionId } = req.params;
        const userId = req.user.id;

        // Check for existing collection with the same name
        const existing = await await models.Collections.findOne({
            where: {
                id: +collectionId,
                createdBy: userId,
                deletedAt: null,
            },
        });

        if (!existing) {
            return handleError(
                res,
                "Collection not found",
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
                    deletedAt: null
                },
                returning: true,
            }
        );

        if (affectedRows === 0) {
            return handleError(
                res,
                "Collection not updated",
                req.body,
                {},
                _statuscode.NOT_FOUND,
                "Update Failed"
            );
        }

        return handleSuccess(
            res,
            "Collection deleted successfully",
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

export const getCollectionsByProjectId = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.params;

        if (!projectId) {
            return handleError(
                res,
                "Project ID is required",
                {},
                {},
                _statuscode.BAD_REQUEST,
                "Project ID is required"
            );
        }

        const collections = await models.Collections.findAll({
            where: {
                projectId: +projectId,
                deletedAt: null
            },
            order: [["name", "ASC"]],
        });

        return handleSuccess(
            res,
            "Fetched collections successfully",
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
                "Collection ID is required",
                {},
                {},
                _statuscode.BAD_REQUEST,
                "Collection ID is required"
            );
        }

        const collections = await models.Collections.findOne({
            where: {
                id: +collectionId,
                deletedAt: null
            },
            include: [
                {
                    model: models.ApiRequest,
                    where: {
                        deletedAt: null,
                        isSave: true
                    },
                }
            ],

            order: [["name", "ASC"]],
            logging: true
        });

        return handleSuccess(
            res,
            "Fetched collections successfully",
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
