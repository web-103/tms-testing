import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  addPlaywrightData,
  getActiveJob,
  runPlaywright,
  runPlaywrightCICD,
  updatePlaywrightHistoryById,
} from "../controller/playwirghtController";

const router = Router();

router.post("/addPlaywrightData", authenticate(), addPlaywrightData);

router.post("/run-tests/:id", authenticate(), runPlaywright);

router.get("/run-tests-ciCD", runPlaywrightCICD);

router.get("/jobs/active", authenticate(), getActiveJob);
router.put(
  "/updatePlaywrightHistoryById/:id",
  authenticate(),
  updatePlaywrightHistoryById
);
export default router;
