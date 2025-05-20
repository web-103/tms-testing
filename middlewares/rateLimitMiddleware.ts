// rateLimiter.ts
import { RateLimiterRedis } from "rate-limiter-flexible";
import redisClient from "../utils/redis";
import { handleError } from "../utils/responseHandler";
import { _statuscode } from "../utils/helper";
import { MIDDLEWARE } from "../utils/constant";

// IP-based limiter
const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "rateLimiter",
  points: 10,
  duration: 60,
  blockDuration: 60,
});

// Middleware
export const rateLimiterMiddleware = () => {
  return async (req: any, res: any, next: any) => {
    try {
      const ip = req.ip;
      let key;

      if (req.path.startsWith("/auth/login")) {
        const email = req.body.email?.toLowerCase() || "unknown";
        key = `login_${email}_${ip}`;
      } else if (req.user?.id) {
        key = `${req.user.id}_${ip}`;
      } else {
        key = `anonymous_${ip}`;
      }

      try {
        await rateLimiter.consume(key);
        next();
      } catch (rejRes: any) {
        // res.status(429).json({
        //   message: "Too many requests, please try again later.",
        //   retryAfterSeconds: Math.round(rejRes.msBeforeNext / 1000),
        // });
        console.error("Error while consuming the key:", rejRes);
        return handleError(
          res,
          MIDDLEWARE.RATE_LIMIT_EXCEEDED,
          { retryAfterSeconds: Math.round(rejRes.msBeforeNext / 1000) },
          {},
          _statuscode.TOO_MANY_REQUESTS,
          MIDDLEWARE.RATE_LIMIT_EXCEEDED
        );
      }
    } catch (error) {
      console.error("Authentication error:", error);
      return handleError(
        res,
        MIDDLEWARE.AUTHENTICATION_ERROR,
        req.body,
        {},
        _statuscode.INTERNAL_SERVER_ERROR,
        MIDDLEWARE.AUTHENTICATION_ERROR
      );
    }
  };
};
