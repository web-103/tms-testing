import { Router } from "express";
import { createCheckoutSessionHandler, stripeWebhook } from "./../controller/subscriptionController";
import { authenticate } from "./../middlewares/authMiddleware";
import { validateRequest } from "./../middlewares/validationMiddleware";
import { createSessionSchema } from "./../validators/subscriptionValidation";
import bodyParser from "body-parser";

const router = Router();

router.post("/createSubscription", authenticate(), validateRequest(createSessionSchema), createCheckoutSessionHandler);

router.post("/webhook/stripe", bodyParser.raw({ type: "application/json" }), stripeWebhook);

export default router;
