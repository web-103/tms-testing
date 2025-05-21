import { Router } from "express";
import {
  login,
  register,
  verifyEmail,
  forgotPassword,
  resetPassword,
  changePassword,
  setPassword,
} from "../controller/authController";
import {
  registerUserSchema,
  loginUserSchema,
  forgotPasswordSchema,
  changePasswordSchema,
} from "../validators/index";
import { validateRequest } from "../middlewares/validationMiddleware";
import { resetPasswordSchema } from "../validators/authValidators";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

router.post("/register", validateRequest(registerUserSchema), register);

router.post("/login", validateRequest(loginUserSchema), login);
router.get("/verify-email/:token", verifyEmail);
router.post(
  "/forgot-password",
  validateRequest(forgotPasswordSchema),
  forgotPassword
);

router.post(
  "/reset-password",
  validateRequest(resetPasswordSchema),
  resetPassword
);

router.post(
  "/change-password",
  validateRequest(changePasswordSchema),
  authenticate(),
  changePassword
);

router.post("/set-password/:token", setPassword);

export default router;
