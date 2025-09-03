// utils/stripe.js
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

// Create a new Stripe Customer
export const createCustomer = async (email, name) => {
  return await stripe.customers.create({
    email,
    name,
  });
};

// Create a Product (Plan Name)
export const createProduct = async (name, description) => {
  return await stripe.products.create({
    name,
    description,
  });
};

// Create a Price (amount in cents, recurring or one-time)
export const createPrice = async (
  plan,
  amount,
  interval: "day" | "week" | "month" | "year" = "month"
) => {
  return await stripe.prices.create({
    product_data: {
      name: plan.name,
    },
    unit_amount: amount, // in cents
    currency: "usd",
    recurring: { interval },
  });
};

// Create a Subscription
export const createSubscription = async (customerId, priceId) => {
  return await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    payment_behavior: "default_incomplete",
    expand: ["latest_invoice.payment_intent"],
  });
};

// Cancel a Subscription
export const cancelSubscription = async (subscriptionId) => {
  return await stripe.subscriptions.cancel(subscriptionId);
};

// Retrieve a Subscription
export const getSubscription = async (subscriptionId) => {
  return await stripe.subscriptions.retrieve(subscriptionId);
};

export const createCheckoutSession = async (
  customerId: string,
  priceId: string,
  successUrl: string,
  cancelUrl: string,
  metadata?: Record<string, string>
) => {
  console.log({
    mode: "subscription",
    payment_method_types: ["card"],
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    // pass metadata so webhook can map subscription -> user/plan
    subscription_data: {
      metadata,
    },
  });

  return stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    // pass metadata so webhook can map subscription -> user/plan
    subscription_data: {
      metadata,
    },
  });
};

export const getLatestInvoiceLink = async (subscriptionId: string) => {
  try {
    const invoices = await stripe.invoices.list({
      subscription: subscriptionId,
      limit: 1,
    });

    if (!invoices.data.length) {
      throw new Error("No invoices found for this subscription");
    }

    const latestInvoice = invoices.data[0];

    return {
      hostedInvoiceUrl: latestInvoice.hosted_invoice_url,
      invoicePdf: latestInvoice.invoice_pdf,
    };
  } catch (error) {
    console.error("Error fetching latest invoice link:", error);
    throw error;
  }
};

export const webhookSignatureVerification = async (body, sig) => {
  try {
    return stripe.webhooks.constructEvent(body, sig!, endpointSecret);
  } catch (err: any) {
    throw new Error(err.message);
  }
};

export default stripe;
