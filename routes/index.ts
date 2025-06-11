import express, { Router } from "express";
import authRoutes from "./authRoutes";
import userRoutes from "./userRoutes";
import roleRoutes from "./roleRoutes";
import permissionRoutes from "./permissionRoutes";
import rolePermissionRoutes from "./rolePermissionRoutes";
import moduleRoutes from "./moduleRoutes";
import projectRoutes from "./projectRoutes";
import planRoutes from "./planRoutes";
import dashboardRoutes from "./dashboardRoutes";
import testCaseRoutes from "./testCaseRoutes";
import testPriority from "./testPriorityRoutes";
import apiTestRunner from "./apiTestRunnerRoutes";
import tagsRoutes from "./tagRoutes";
import apiTestExecute from "./apiTestExecute";
import encyptDetails from "./encryptRoutes";
import utilityRoutes from "./utilityRoutes";

const router: Router = express.Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/projects", projectRoutes);
router.use("/roles", roleRoutes);
router.use("/permissions", permissionRoutes);
router.use("/role-permissions", rolePermissionRoutes);
router.use("/module", moduleRoutes);
// router.use("/testsuits", testsuitsRoutes);
router.use("/plans", planRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/test-case", testCaseRoutes);
router.use("/test-priority", testPriority);
router.use("/api-test-runner", apiTestRunner);
router.use("/tags", tagsRoutes);
router.use("/apiTestExecute", apiTestExecute);
router.use("/encrypt", encyptDetails);
router.use("/utils", utilityRoutes);

export default router;
