import { Router } from "express";
import { authenticate, authorize } from "../middlewares/authMiddleware";
import {
  updateProject,
  getProjectById,
  getProjects,
  deleteProject,
} from "../controllers111/projectController";
import {
  createProjectSchema,
  updateProjectSchema,
  getProjectByIdSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";
import { createProject, listProjects } from "../controller/projectController";

const router = Router();

router.post(
  "/create-project",
  authenticate(),
  validateRequest(createProjectSchema),
  createProject
);

router.put(
  "/update-project/:id",
  authenticate(),
  validateRequest(updateProjectSchema),
  updateProject
);

router.delete("/delete-project/:id", authenticate(), deleteProject);

router.get(
  "/:id",
  authenticate(),
  validateRequest(getProjectByIdSchema),
  getProjectById
);

router.get("/", authenticate(), listProjects);

export default router;
