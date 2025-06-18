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

// API 3.1
router.post("/register", validateRequest(registerUserSchema), register);

// API 3.2
router.post("/login", validateRequest(loginUserSchema), login);

// API 3.3
router.get("/verify-email/:token", verifyEmail);

// API 3.4
router.post(
  "/forgot-password",
  validateRequest(forgotPasswordSchema),
  forgotPassword
);

// API 3.5
router.post(
  "/reset-password",
  validateRequest(resetPasswordSchema),
  resetPassword
);

// API 3.6
router.post(
  "/change-password",
  validateRequest(changePasswordSchema),
  authenticate(),
  changePassword
);

// API 3.7
router.post("/set-password/:token", setPassword);

export default router;
