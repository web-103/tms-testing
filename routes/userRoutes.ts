import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import {
  createUser,
  updateUser,
  deleteUser,
  getUser,
  getAllUsers,
  getAllTags,
  generateQAReport,
  changePassword,
  listUsers,
  generate_test_structure,
  resendVerificationLink,
  userList,
  sendSignUpLink,
  organizationList,
  generateAdminReport,
  connectJiraIntegration,
  updateJiraIntegration,
  listJiraTickets,
  listJiraProjects,
  deleteJiraIntegration,
  getUserPlansWithSubscription,
} from "../controller/userController";
import { validateRequest } from "../middlewares/validationMiddleware";
import {
  createUserSchema,
  createUserSignUpLinkSchema,
  updateUserSchema,
} from "../validators/userValidator";
import {
  changePasswordSchema,
  connectedToJiraSchema,
} from "../validators/index";

const router = Router();

// API 16.1
router.get("/tags", authenticate(), getAllTags);

// API 16.2
router.get("/list", authenticate(), listUsers);

// API 16.3
router.get("/user-dropdown", authenticate(), userList);

// API 16.4
router.get("/organization-list", authenticate(), organizationList);

// API 16.5
router.post(
  "/create-user",
  validateRequest(createUserSchema),
  authenticate(),
  createUser
);

// API 16.6
router.post(
  "/create-user/invite",
  validateRequest(createUserSignUpLinkSchema),
  authenticate(),
  sendSignUpLink
);

// API 16.7
router.put(
  "/update-user/:id",
  validateRequest(updateUserSchema),
  authenticate(),
  updateUser
);

// API 16.8
router.put(
  "/updates-users/:id",
  validateRequest(updateUserSchema),
  authenticate(),
  updateUser
);

// API 16.9
router.delete("/delete-user/:id", authenticate(), deleteUser);

// API 16.10
router.get("/:id", authenticate(), getUser);
router.get("/subscription/:id", authenticate(), getUserPlansWithSubscription);

// API 16.11
router.put(
  "/changePassword",
  authenticate(),
  validateRequest(changePasswordSchema),
  changePassword
);

// API 16.12
router.get("/", authenticate(), getAllUsers);

// API 16.13
router.get("/qa/generate-report", authenticate(), generateQAReport);

// API 16.14
router.get("/admin/generate-report", authenticate(), generateAdminReport);

// API 16.15
router.post(
  "/connect/jira",
  authenticate(),
  validateRequest(connectedToJiraSchema),
  connectJiraIntegration
);

// API 16.16
// Route: routes/user.routes.ts (or wherever you're registering routes)
router.put(
  "/connect/jira",
  authenticate(),
  validateRequest(connectedToJiraSchema),
  updateJiraIntegration
);

// API 16.17
router.delete(
  "/disconnect/jira/:projectId",
  authenticate(),
  deleteJiraIntegration
);

// API 16.18
router.post("/jira/projects/:id", authenticate(), listJiraProjects);

// API 16.19
router.get("/jira/tickets", authenticate(), listJiraTickets);

// API 16.20
router.post("/generate-test-structure", generate_test_structure);

// API 16.21
router.post("/resend-email-verification", resendVerificationLink);

export default router;
