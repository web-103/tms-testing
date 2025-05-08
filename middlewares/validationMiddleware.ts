import { Request, Response, NextFunction } from "express";
import { Schema } from "joi";
import { JOIVALIDATION } from "../utils/constant";
import { _error } from "../utils/responseHandler";

export const validateRequest = (schema: Schema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // 1. Check if the body is missing (undefined or empty)
      if (!req.body || Object.keys(req.body).length === 0) {
        // If the body is missing or empty, return an error for all required fields
        const requiredFields = schema.describe().keys;
        const errors = Object.keys(requiredFields).map((key) => ({
          field: key,
          message: `${key} is required.`,
        }));

        return _error(res, JOIVALIDATION.VALIDATION_ERROR, 422, { errors });
      }

      const schemaError = schema.validate(req.body, {
        abortEarly: false, // Collect all errors
        stripUnknown: false, // Keep unknown keys
        allowUnknown: false, // Disallow unknown keys
        presence: "required", // Ensure fields are required
      });

      console.log("schemaError  ", schemaError);

      if (schemaError.error) {
        const errors = schemaError.error.details.map((detail) => ({
          field: detail.context?.key || "unknown",
          message: detail.message.replace(/"/g, ""),
        }));

        return _error(res, JOIVALIDATION.VALIDATION_ERROR, 422, { errors });
      }
      req.body = schemaError.value; 
      next();
    } catch (err) {
      return _error(res, JOIVALIDATION.INTERNAL_SERVER_ERROR, 500, {});
    }
  };
};
