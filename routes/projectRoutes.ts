import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { createProjectSchema, updateProjectSchema } from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";
import {
  createProject,
  listProjects,
  updateProject,
  deleteProject,
  viewProject,
  getProjects,
} from "../controller/projectController";

const router = Router();

// API 9.1
router.post(
  "/create-project",
  authenticate(),
  validateRequest(createProjectSchema),
  createProject
);

// API 9.2
router.put(
  "/update-project/:id",
  authenticate(),
  validateRequest(updateProjectSchema),
  updateProject
);

// API 9.3
router.delete("/delete-project/:id", authenticate(), deleteProject);

// API 9.4
router.get("/list", authenticate(), getProjects); // Listing API

// API 9.5
router.get("/:id", authenticate(), viewProject);

// API 9.6
router.get("/", authenticate(), listProjects);

export default router;
