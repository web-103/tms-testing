import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  getUnreadNotificationCount,
  listAllNotifications,
  updateNotification,
} from "../controller/notificationController";

const router = Router();

router.get("/", authenticate(), listAllNotifications);
router.put("/:id", authenticate(), updateNotification);
router.get("/unread-count", authenticate(), getUnreadNotificationCount);

export default router;
