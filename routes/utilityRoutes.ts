import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { getAllAuditTrails } from "../controller/utilityController";

const router = Router();

// API 17.1
router.get("/get-all-audit-trails", authenticate(), getAllAuditTrails);

export default router;
