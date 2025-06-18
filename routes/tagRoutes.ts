import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createTag,
  updateTag,
  deleteTag,
  getTagById,
  listAllTags,
} from "../controller/tagController";
import { validateRequest } from "../middlewares/validationMiddleware";
import { createTagSchema, updateTagSchema } from "../validators/tagValidators";

const router = Router();

// API 12.1
router.get("/", authenticate(), listAllTags);

// API 12.2
router.post(
  "/create-tag",
  validateRequest(createTagSchema),
  authenticate(),
  createTag
);

// API 12.3
router.put(
  "/update-tag/:id",
  validateRequest(updateTagSchema),
  authenticate(),
  updateTag
);

// API 12.4
router.delete("/delete-tag/:id", authenticate(), deleteTag);

// API 12.5
router.get("/:id", authenticate(), getTagById);

export default router;
