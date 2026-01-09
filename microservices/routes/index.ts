import express, { Router } from "express";

const router: Router = express.Router();

import playwrightRoutes from "./playwrightRoute";

router.use("/playwright", playwrightRoutes);

export default router;
