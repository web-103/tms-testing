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
  deleteJiraIntegration
} from "../controller/userController";
import { validateRequest } from "../middlewares/validationMiddleware";
import {
  createUserSchema,
  createUserSignUpLinkSchema,
  updateUserSchema,
} from "../validators/userValidator";
import { changePasswordSchema, connectedToJiraSchema } from "../validators/index";

const router = Router();

router.get("/tags", authenticate(), getAllTags);

router.get("/list", authenticate(), listUsers);

router.get("/user-dropdown", authenticate(), userList);

router.get("/organization-list", authenticate(), organizationList);

router.post(
  "/create-user",
  validateRequest(createUserSchema),
  authenticate(),
  createUser
);

router.post(
  "/create-user/invite",
  validateRequest(createUserSignUpLinkSchema),
  authenticate(),
  sendSignUpLink
);
router.put(
  "/update-user/:id",
  validateRequest(updateUserSchema),
  authenticate(),
  updateUser
);

router.put(
  "/updates-users/:id",
  validateRequest(updateUserSchema),
  authenticate(),
  updateUser
);

router.delete("/delete-user/:id", authenticate(), deleteUser);

router.get("/:id", authenticate(), getUser);

router.put(
  "/changePassword",
  authenticate(),
  validateRequest(changePasswordSchema),
  changePassword
);

router.get("/", authenticate(), getAllUsers);

router.get("/qa/generate-report", authenticate(), generateQAReport);
router.get("/admin/generate-report", authenticate(), generateAdminReport);
router.post("/connect/jira",authenticate(),  validateRequest(connectedToJiraSchema),connectJiraIntegration);
// Route: routes/user.routes.ts (or wherever you're registering routes)
router.put(
  "/connect/jira",
  authenticate(),
  validateRequest(connectedToJiraSchema),
  updateJiraIntegration
);

router.delete(
  "/disconnect/jira/:projectId",
  authenticate(),
  deleteJiraIntegration
)
router.post(
  "/jira/projects/:id",
  authenticate(),
  listJiraProjects
);
router.get("/jira/tickets", authenticate(), listJiraTickets);

router.post("/generate-test-structure", generate_test_structure);

router.post("/resend-email-verification", resendVerificationLink);


export default router;
