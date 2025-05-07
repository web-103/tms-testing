import { Router } from "express";
import {
  createRole,
  getRoles,
  updateRole,
  deleteRole,
  listRoles
} from "../controller/roleController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post("/create-role", authenticate(), createRole);

router.get("/list", authenticate(), getRoles);

router.put("/update-role/:id", authenticate(), updateRole);

router.delete("/:id", authenticate(), deleteRole);

router.get("/", authenticate(), listRoles)

export default router;
