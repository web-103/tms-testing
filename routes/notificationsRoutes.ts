import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  deleteNotification,
  getUnreadNotificationCount,
  listAllNotifications,
  updateNotification,
} from "../controller/notificationController";

const router = Router();

router.get("/", authenticate(), listAllNotifications);
router.put("/:id", authenticate(), updateNotification);
router.delete("/:id", authenticate(), deleteNotification);
router.get("/unread-count", authenticate(), getUnreadNotificationCount);

export default router;
