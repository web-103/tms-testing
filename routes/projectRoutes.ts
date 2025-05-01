import { Router } from "express";
import { authenticate, authorize } from "../middlewares/authMiddleware";
import { createProject } from "./../controllers/projectController";

const router = Router();

router.post("/create-project", authenticate(), createProject);

export default router;
