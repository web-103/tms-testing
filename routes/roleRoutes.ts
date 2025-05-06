import { Router } from "express";
import {
  createRole,
  getRoles,
  updateRole,
  deleteRole,
} from "../controller/roleController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post("/create-role", authenticate(), createRole);

router.get("/", authenticate(), getRoles);

router.put("/update-role/:id", authenticate(), updateRole);

router.delete("/:id", authenticate(), deleteRole);

export default router;
