import { Router } from "express";
import { createCiCdPipeline } from "../controller/ciCdController";

const router = Router();

router.post("/cicd-webhook", createCiCdPipeline);

export default router;
