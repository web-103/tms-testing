import { Request, Response } from "express";
import { Op } from "sequelize";
import Stripe from "stripe";
import models from "../models";
import { handleError, handleSuccess } from "../utils/responseHandler";
import { _getError, _statuscode } from "../utils/helper";
import stripe, {
  createCheckoutSession,
  createCustomer,
  createPrice,
  webhookSignatureVerification,
} from "../utils/stripe";

export const createCheckoutSessionHandler = async (
  req: Request<
    {},
    {},
    { planId: number; successUrl: string; cancelUrl: string }
  >,
  res: Response
) => {
  try {
    const { planId } = req.body;
    const userId = +req.user.id;

    const successUrl = process.env.FRONTED_BASE_URL + "/my-plans";
    const cancelUrl = process.env.FRONTED_BASE_URL + "/my-plans";

    // 1️⃣ Get user from DB
    const user = await models.Users.findByPk(userId);
    console.log(
      "🚀 ~ createCheckoutSessionHandler ~ user:",
      user.stripeCustomerId
    );
    if (!user) {
      return handleError(
        res,
        "USER_NOT_FOUND",
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Create Checkout Session"
      );
    }

    // 2️⃣ Create Stripe Customer if not exists
    let stripeCustomerId = user.stripeCustomerId;
    if (!user.stripeCustomerId) {
      const customer = await createCustomer(
        user.email,
        `${user.firstName} ${user.lastName}`
      );

      user.stripeCustomerId = customer.id;
      stripeCustomerId = customer.id;
      await user.save();
    }

    // 3️⃣ Get Plan
    const plan = await models.Plan.findByPk(planId);
    if (!plan) {
      return handleError(
        res,
        "PLAN_NOT_FOUND",
        req.body,
        {},
        _statuscode.NOT_FOUND,
        "Create Checkout Session"
      );
    }

    // 4️⃣ Create Stripe Price if missing
    if (!plan.stripePriceId) {
      const price = await createPrice(plan, +plan.price * 100, "month");

      plan.stripePriceId = price.id;
      await plan.save();
    }

    // 5️⃣ Create Checkout Session
    console.log(
      "🚀 ~ createCheckoutSessionHandler ~ session:",
      plan.stripePriceId
    );
    const session = await createCheckoutSession(
      stripeCustomerId,
      plan.stripePriceId,
      successUrl,
      cancelUrl
    );
    console.log("🚀 ~ createCheckoutSessionHandler ~ session:", session);
    const Subscription = await models.Subscription.create({
      userId: req.user.id,
      planId: plan.id,
      stripeSessionId: session.id,
      status: "pending",
      startDate: new Date(),
      endDate: new Date(Date.now() + plan.numberOfDays * 24 * 60 * 60 * 1000),
    });

    await models.UserPlans.update(
      { deletedAt: new Date() },
      { where: { userId, deletedAt: null } }
    );

    await models.UserPlans.create({
      userId: +userId,
      planId: plan.id,
      isActive: true,
      numberOfDays: plan.numberOfDays,
      numberOfQa: plan.numberOfQa,
      subscriptionId: Subscription.id,
    });

    return handleSuccess(
      res,
      "CHECKOUT_SESSION_CREATED",
      { url: session.url },
      {},
      _statuscode.OK,
      "Create Checkout Session"
    );
  } catch (error) {
    console.error("Error in createCheckoutSessionHandler", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Checkout Session"
    );
  }
};


export const stripeWebhook = async (
    req: Request,
    res: Response
) => {
    try {
        const sig = req.headers["stripe-signature"];
        console.log(req.body, "🚀 ~ stripeWebhook ~ event:", sig);
        const event = req.body;
        // const event = await webhookSignatureVerification(req.body, sig)
        // ✅ Return Session URL
        switch (event.type) {
            case "checkout.session.completed": {
                const session = event.data.object as any;
                console.log("🚀 ~ stripeWebhook ~ session:", session)
                const stripeSubscriptionId = session.subscription as string; // session.subscription is string | null
                console.log("✅ Checkout session completed", session.id, stripeSubscriptionId);
                const existingSub = await models.Users.findOne({
                    where: {
                        stripeCustomerId: session.customer as string,
                    },
                    order: [["id", "ASC"]],
                });

                if (existingSub) {
                    const existingSubs = await models.Subscription.findOne({
                        where: {
                            userId: existingSub.id,
                            status: "active"
                        },
                        order: [["id", "ASC"]],
                    });

                    if (existingSubs.stripeSubscriptionId) {
                        const stripeSub = await stripe.subscriptions.retrieve(existingSubs.stripeSubscriptionId);
                        if (stripeSub.status !== "canceled") {
                            await stripe.subscriptions.cancel(existingSubs.stripeSubscriptionId);
                        }
                    }
                    existingSubs.status = "canceled";
                    existingSubs.endDate = new Date();
                    await existingSubs.save();
                }
                // Example DB query
                await models.Subscription.update(
                    { status: "active", stripeSubscriptionId },
                    { where: { stripeSessionId: session.id } }
                );
                break;
            }

            case "invoice.payment_failed": {
                const invoice: any = event.data.object as Stripe.Invoice;
                const stripeSubscriptionId = invoice.subscription as string;
                console.log("❌ Payment failed", invoice.id, stripeSubscriptionId);

                // Example DB query
                await models.Subscription.update(
                    { status: "past_due" },
                    { where: { stripeSubscriptionId } }
                );
                break;
            }

            default:
                console.log(`Unhandled event type ${event.type}`);
        }

        return handleSuccess(
            res,
            "CHECKOUT_SESSION_CREATED",
            {},
            {},
            _statuscode.OK,
            "Create Checkout Session"
        );

        // Example DB query
        await models.Subscription.update(
          { status: "active", stripeSubscriptionId },
          { where: { stripeSessionId: session.id } }
        );
        break;
      }

      case "invoice.payment_failed": {
        const invoice: any = event.data.object as Stripe.Invoice;
        const stripeSubscriptionId = invoice.subscription as string;
        console.log("❌ Payment failed", invoice.id, stripeSubscriptionId);

        // Example DB query
        await models.Subscription.update(
          { status: "past_due" },
          { where: { stripeSubscriptionId } }
        );
        break;
      }

      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    return handleSuccess(
      res,
      "CHECKOUT_SESSION_CREATED",
      {},
      {},
      _statuscode.OK,
      "Create Checkout Session"
    );
  } catch (error) {
    console.error("Error in createCheckoutSessionHandler", error);
    return handleError(
      res,
      _getError(error),
      req.body,
      {},
      _statuscode.SERVER_ERROR,
      "Create Checkout Session"
    );
  }
};
