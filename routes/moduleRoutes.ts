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
import {
  createModuleSchema,
  updateModuleSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

router.post(
  "/create-module",
  authenticate(),
  validateRequest(createModuleSchema),
  createModule
);

router.get("/", authenticate(), listModule);

router.get("/dropdown", authenticate(), listModuleDropdown);

router.get(
  "/:id",
  authenticate(),
  getModule
);

router.put(
  "/update-module/:id",
  authenticate(),
  validateRequest(updateModuleSchema),
  updateModule
);

router.delete("/delete-module/:id", authenticate(), deleteModule);

export default router;
