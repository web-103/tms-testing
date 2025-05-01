import { Router } from "express";
import {
  createRole,
  getRoles,
  updateRole,
  deleteRole,
} from "../controllers/roleController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post("/", authenticate(), createRole);

router.get("/", authenticate(), getRoles);

router.put("/:id", authenticate(), updateRole);

router.delete("/:id", authenticate(), deleteRole);

export default router;
