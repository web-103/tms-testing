import {
  createCollection,
  createCollectionEnvironment,
  deleteCollection,
  deleteCollectionEnvironment,
  getAllCollectionEnvironments,
  getCollectionDetails,
  getCollectionsByProjectId,
  getFiles,
  getSingleCollectionEnvironment,
  updateCollection,
  updateCollectionEnvironment,
} from "./../controller/collectionController";
import { Router } from "express";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import {
  createCollectionEnvironmentSchema,
  createCollectionSchema,
  updateApiRequestSchema,
  updateCollectionSchema,
} from "./../validators/collectionValidations";
import {
  createApiRequest,
  updateIsSaveRequest,
} from "./../controller/apiSendRequest";
import {
  getAllApiRunnerHistories,
  getApiRunnerHistoryById,
  deleteApiRunnerHistory,
} from "./../controller/apiRunnerHistoryController";

const router = Router();

// API 2.1
router.post(
  "/create-collection",
  authenticate(),
  validateRequest(createCollectionSchema),
  createCollection
);

// API 2.2
router.get(
  "/get-all-collection/:projectId",
  authenticate(),
  getCollectionsByProjectId
);

// API 2.3
router.get(
  "/get-single-collection/:collectionId",
  authenticate(),
  getCollectionDetails
);

// API 2.4
router.put(
  "/update-collection/:collectionId",
  authenticate(),
  validateRequest(updateCollectionSchema),
  updateCollection
);

// API 2.5
router.delete(
  "/delete-collection/:collectionId",
  authenticate(),
  deleteCollection
);

// API 2.6
router.post("/api-send-request", authenticate(), createApiRequest);

// API 2.7
router.put(
  "/update-save-api-request/:requesId",
  authenticate(),
  validateRequest(updateApiRequestSchema),
  updateIsSaveRequest
);

// API 2.8
router.post(
  "/create-environment",
  authenticate(),
  validateRequest(createCollectionEnvironmentSchema),
  createCollectionEnvironment
);

// API 2.9
router.put(
  "/update-environment/:id",
  authenticate(),
  validateRequest(createCollectionEnvironmentSchema),
  updateCollectionEnvironment
);

// API 2.10
router.delete(
  "/delete-environment/:id",
  authenticate(),
  deleteCollectionEnvironment
);

// API 2.11
router.get(
  "/environmentList/:projectId",
  authenticate(),
  getAllCollectionEnvironments
);

// API 2.12
router.get(
  "/environmentDetails/:id",
  authenticate(),
  getSingleCollectionEnvironment
);

router.post(
  "/get-files",
  getFiles
);

// API Runner History Routes
// API 2.13 - Get all API runner histories
router.get(
  "/api-runner-histories",
  authenticate(),
  getAllApiRunnerHistories
);

// API 2.14 - Get single API runner history by ID
router.get(
  "/api-runner-histories/:id",
  authenticate(),
  getApiRunnerHistoryById
);

// API 2.15 - Delete API runner history
router.delete(
  "/api-runner-histories/:id",
  authenticate(),
  deleteApiRunnerHistory
);

export default router;
