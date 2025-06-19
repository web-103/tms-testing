import { encryptDetails } from "../controller/encryptController";
import { Router } from "express";

const router = Router();

// API 5.1
router.post("/encrypt-details", encryptDetails);

export default router;
