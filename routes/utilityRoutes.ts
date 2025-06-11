import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware";
import { getAllAuditTrails } from "../controller/utilityController";

const router = Router();

router.get("/get-all-audit-trails", authenticate(), getAllAuditTrails);

export default router;
