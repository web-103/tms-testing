import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createProjectSchema,
  updateProjectSchema,
  getProjectByIdSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";
import {
  createProject,
  listProjects,
  updateProject,
  deleteProject,
  viewProject,
} from "../controller/projectController";

const router = Router();

router.post(
  "/create-project",
  authenticate(),
  validateRequest(createProjectSchema),
  createProject
);

router.put(
  " /:id",
  authenticate(),
  validateRequest(updateProjectSchema),
  updateProject
);

router.delete("/delete-project/:id", authenticate(), deleteProject);

router.get(
  "/:id",
  authenticate(),
  validateRequest(getProjectByIdSchema),
  viewProject
);

router.get("/", authenticate(), listProjects);

export default router;
