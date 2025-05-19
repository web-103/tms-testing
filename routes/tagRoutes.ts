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
import { rateLimiterMiddleware } from "../middlewares/rateLimitMiddleware";

const router = Router();

router.get("/", authenticate(), listAllTags);

router.post(
  "/create-tag",
  validateRequest(createTagSchema),
  authenticate(),
  rateLimiterMiddleware(),
  createTag
);

router.put(
  "/update-tag/:id",
  validateRequest(updateTagSchema),
  authenticate(),
  updateTag
);

router.delete("/delete-tag/:id", authenticate(), deleteTag);

router.get("/:id", authenticate(), getTagById);

export default router;
