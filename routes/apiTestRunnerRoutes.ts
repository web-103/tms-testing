import { createCollection, deleteCollection, getCollectionsByProjectId, updateCollection } from "./../controller/collectionController";
import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import { createApiRequestSchema, createCollectionSchema } from "./../validators/collectionValidations";
import { createApiRequest } from "./../controller/apiSendRequest";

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

router.put(
    "/update-collection/:collectionId",
    authenticate(),
    validateRequest(createCollectionSchema),
    updateCollection
);

router.delete(
    "/:collectionId",
    authenticate(),
    deleteCollection
);

router.post(
    "/api-send-request",
    authenticate(),
    createApiRequest
);

export default router;