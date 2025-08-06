import { Router } from "express";
import { createCiCdPipeline } from "../controller/ciCdController";

const router = Router();

router.post("/", createCiCdPipeline);

export default router;
