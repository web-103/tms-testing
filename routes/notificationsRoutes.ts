import { Router } from "express";
import { createCiCdPipeline } from "../controller/ciCdController";
import { authenticate } from "../middlewares/authMiddleware";
import {
    getUnreadNotificationCount,
  listAllNotifications,
  updateNotification,
} from "../controller/notificationController";

const router = Router();

router.post("/", createCiCdPipeline);
router.get("/", authenticate(), listAllNotifications);
router.put("/:id", authenticate(), updateNotification);
router.get("/unread-count", authenticate(), getUnreadNotificationCount);

export default router;
