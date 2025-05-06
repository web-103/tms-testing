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

// POST_/api/projects/create-project
router.post(
  "/create-project",
  authenticate(),
  validateRequest(createProjectSchema),
  createProject
);

// PUT_/api/projects/update-project
router.put(
  "/update-project/:id",
  authenticate(),
  validateRequest(updateProjectSchema),
  updateProject
);

// DELETE_/api/projects/delete-project
router.delete("/delete-project/:id", authenticate(), deleteProject);

// GET_/api/projects
router.get(
  "/:id",
  authenticate(),
  validateRequest(getProjectByIdSchema),
  getProjectById
);

router.get("/", authenticate(), listProjects);

export default router;
