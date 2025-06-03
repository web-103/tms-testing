import { createCollection, deleteCollection, getCollectionDetails, getCollectionsByProjectId, updateCollection } from "./../controller/collectionController";
import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import { createCollectionSchema, updateApiRequestSchema } from "./../validators/collectionValidations";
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
    validateRequest(createCollectionSchema),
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

export default router;