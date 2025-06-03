import { encryptDetails } from "../controller/encryptController";
import { Router } from "express";


const router = Router();

router.post(
  "/encrypt-details",
  encryptDetails
);

export default router;
