import { Router } from "express";
import {
  createDefect,
  updateDefect,
} from "../controller/defectManagementController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post(
  "/create-defect",
  authenticate(),
  createDefect
);


router.put(
  "/update-defect/:id",
  authenticate(),
  updateDefect
);

export default router;
