import { Router } from "express";
import {
  createPlaywrightScriptTestHistory,
  getAllPlaywrightScriptTestHistories,
  getPlaywrightScriptTestHistoryById,
  updatePlaywrightScriptTestHistory,
  deletePlaywrightScriptTestHistory,
} from "../controller/playwrightScriptTestHistoryController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post("/", authenticate(), createPlaywrightScriptTestHistory);
router.get("/", authenticate(), getAllPlaywrightScriptTestHistories);
router.get("/:id", authenticate(), getPlaywrightScriptTestHistoryById);
router.put("/:id", authenticate(), updatePlaywrightScriptTestHistory);
router.delete("/:id", authenticate(), deletePlaywrightScriptTestHistory);

export default router;
