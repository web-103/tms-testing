import { Router } from "express";
import {
  createModule,
  getModule,
  updateModule,
  deleteModule,
  listModule,
} from "../controllers/moduleController";
import { authenticate, authorize } from "../middlewares/authMiddleware";

const router = Router();

router.post("/", authenticate(), authorize(), createModule);

router.get("/", authenticate(), listModule);

router.get("/:id", authenticate(), getModule);

router.put("/:id", authenticate(), updateModule);

router.delete("/:id", authenticate(), deleteModule);

export default router;
