import { Router } from "express";
import { authenticate, authorize } from "../middlewares/authMiddleware";
import {
  createUser,
  updateUser,
  deleteUser,
  getUser,
  getAllUsers,
} from "../controllers111/userController";

const router = Router();

router.post("/create-user", authenticate(), authorize(), createUser);

router.put("/update-user/:id", authenticate(), updateUser);

router.delete("/delete-user/:id", authenticate(), deleteUser);

router.get("/:id", authenticate(), getUser);

router.get("/", authenticate(), authorize(), getAllUsers);

export default router;
