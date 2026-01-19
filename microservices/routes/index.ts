import express, { Router } from "express";

const router: Router = express.Router();

import playwrightRoutes from "./playwrightRoute";
import defectRoutes from "./defectManagementRoutes";

router.use("/playwright", playwrightRoutes);
router.use("/defect", defectRoutes);

export default router;
