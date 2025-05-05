import { Router } from "express";
import {
  createModule,
  getModule,
  updateModule,
  deleteModule,
  listModule,
} from "../controllers111/moduleController";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createModuleSchema,
  getModuleByIdSchema,
  updateModuleSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";

const router = Router();

router.post(
  "/",
  authenticate(),
  validateRequest(createModuleSchema),
  createModule
);

router.get("/", authenticate(), listModule);

router.get(
  "/:id",
  authenticate(),
  validateRequest(getModuleByIdSchema),
  getModule
);

router.put(
  "/:id",
  authenticate(),
  validateRequest(updateModuleSchema),
  updateModule
);

router.delete("/:id", authenticate(), deleteModule);

export default router;
