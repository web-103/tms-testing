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

router.get("/list", authenticate(), getProjects); // Listing API

router.get("/:id", authenticate(), viewProject);

router.get("/", authenticate(), listProjects);

export default router;
