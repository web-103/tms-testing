import { Router } from "express";
import {
  createModule,
  getModule,
  updateModule,
  deleteModule,
  listModule,
  listModuleDropdown,
} from "../controller/moduleController";
import { authenticate } from "../middlewares/authMiddleware";
import { createModuleSchema, updateModuleSchema } from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

// API 6.1
router.post(
  "/create-module",
  authenticate(),
  validateRequest(createModuleSchema),
  createModule
);

// API 6.2
router.get("/", authenticate(), listModule);

// API 6.3
router.get("/dropdown", authenticate(), listModuleDropdown);

// API 6.4
router.get("/:id", authenticate(), getModule);

// API 6.5
router.put(
  "/update-module/:id",
  authenticate(),
  validateRequest(updateModuleSchema),
  updateModule
);

// API 6.6
router.delete("/delete-module/:id", authenticate(), deleteModule);

export default router;
