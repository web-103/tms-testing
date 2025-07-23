import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  addPlaywrightData,
  createPlaywrightReport,
  getPlaywrightCreationHistory,
  getPlaywrightHistoryById,
} from "../controller/playwrightController";

const router = Router();

router.get("/create-report", createPlaywrightReport);
router.post("/addPlaywrightData", authenticate(), addPlaywrightData);
router.get(
  "/getPlaywrightCreationHistory",
  authenticate(),
  getPlaywrightCreationHistory
);
router.get(
  "/getPlaywrightHistoryById/:id",
  authenticate(),
  getPlaywrightHistoryById
);

export default router;
