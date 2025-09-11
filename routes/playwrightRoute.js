import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  addPlaywrightData,
  createPlaywrightReport,
  deletePlaywrightHistoryById,
  getActiveJob,
  getPlaywrightCreationHistory,
  getPlaywrightHistoryById,
  runPlaywright,
  runPlaywrightCICD,
  updatePlaywrightHistoryById,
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

router.delete(
  "/deletePlaywrightHistoryById/:id",
  authenticate(),
  deletePlaywrightHistoryById
);

router.put(
  "/updatePlaywrightHistoryById/:id",
  authenticate(),
  updatePlaywrightHistoryById
);

router.post("/run-tests/:id", authenticate(), runPlaywright);

router.get("/run-tests-ciCD", runPlaywrightCICD);

router.get("/jobs/active", authenticate(), getActiveJob);

export default router;
