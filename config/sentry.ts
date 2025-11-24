import * as Sentry from "@sentry/node";
import * as dotenv from "dotenv";
import { ENVIRONMENTS } from "../utils/constant";

dotenv.config();

const isDev = process.env.ENVIRONMENT === ENVIRONMENTS.DEVELOPMENT;

if (isDev) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || "development",
    tracesSampleRate: 0,
  });
}

export { Sentry };
