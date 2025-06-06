import { createCollection, createCollectionEnvironment, deleteCollection, deleteCollectionEnvironment, getAllCollectionEnvironments, getCollectionDetails, getCollectionsByProjectId, getSingleCollectionEnvironment, updateCollection, updateCollectionEnvironment } from "./../controller/collectionController";
import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import { createCollectionEnvironmentSchema, createCollectionSchema, updateApiRequestSchema, updateCollectionSchema } from "./../validators/collectionValidations";
import { createApiRequest, updateIsSaveRequest } from "./../controller/apiSendRequest";

const router = Router();

router.post(
    "/create-collection",
    authenticate(),
    validateRequest(createCollectionSchema),
    createCollection
);

router.get(
    "/get-all-collection/:projectId",
    authenticate(),
    getCollectionsByProjectId
);

router.get(
    "/get-single-collection/:collectionId",
    authenticate(),
    getCollectionDetails
);

router.put(
    "/update-collection/:collectionId",
    authenticate(),
    validateRequest(updateCollectionSchema),
    updateCollection
);

router.delete(
    "/delete-collection/:collectionId",
    authenticate(),
    deleteCollection
);

router.post(
    "/api-send-request",
    authenticate(),
    createApiRequest
);

router.put(
    "/update-save-api-request/:requesId",
    authenticate(),
    validateRequest(updateApiRequestSchema),
    updateIsSaveRequest
);

router.post(
    "/create-environment",
    authenticate(),
    validateRequest(createCollectionEnvironmentSchema),
    createCollectionEnvironment
);

router.put(
    "/update-environment/:id",
    authenticate(),
    validateRequest(createCollectionEnvironmentSchema),
    updateCollectionEnvironment
);

router.delete(
    "/delete-environment/:id",
    authenticate(),
    deleteCollectionEnvironment
);

router.get(
    "/environmentList/:projectId",
    authenticate(),
    getAllCollectionEnvironments
);

router.get(
    "/environmentDetails/:id",
    authenticate(),
    getSingleCollectionEnvironment
);

export default router;