import { MIDDLEWARE } from "../utils/constant";
import { _statuscode } from "../utils/helper";
import { handleError } from "../utils/responseHandler";

const allowedHeaders = [
  // Client identification
  "user-agent",
  "origin",
  "referer",

  // Content and transport
  "content-type",
  "content-length",
  "accept",
  "accept-language",
  "accept-encoding",

  // Security & control
  "authorization",
  "cache-control",
  "pragma",
  "connection",
  "host",

  // Optional: Allow for testing tools like Postman (can be removed in production)
  "postman-token",

  // Optional: for special cases (e.g., dev tunneling tools like ngrok)
  "ngrok-skip-browser-warning",
  "if-none-match"
];

export const validateHeaders = () => {
  return async (req: any, res: any, next: any) => {
    try {
      const receivedHeaders = Object.keys(req.headers);
      const extraHeaders = receivedHeaders.filter(
        (header) => !allowedHeaders.includes(header.toLowerCase())
      );

      if (extraHeaders.length > 0) {
        return res.status(400).json({
          success: false,
          message: `Blocked request: Unallowed headers - ${extraHeaders.join(
            ", "
          )}`,
        });
      }

      next();
    } catch (error) {
      console.error("Header Validation error:", error);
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
