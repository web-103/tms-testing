import { Request, Response, NextFunction } from "express";
import { Schema } from "joi";
import { _statuscode, JOIVALIDATION } from "../utils/constant";
import { _error, handleError } from "../utils/responseHandler";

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

        return handleError(
          res,
          JOIVALIDATION.VALIDATION_ERROR,
          req.body,
          { errors },
          _statuscode.BAD_REQUEST,
          "Validation Error"
        ); 
      }

      const schemaError = schema.validate(req.body, {
        abortEarly: false, // Collect all errors
        stripUnknown: false, // Keep unknown keys
        allowUnknown: false, // Disallow unknown keys
        presence: "required", // Ensure fields are required
      });

      if (schemaError.error) {
        const errors = schemaError.error.details.map((detail) => ({
          field: detail.context?.key || "unknown",
          message: detail.message.replace(/"/g, ""),
        }));

        return handleError(
          res,
          {errors},
          req.body,
          {errors},
          _statuscode.VALIDATON_ERROR,
          "Validation Error"
        );
      }
      req.body = schemaError.value;
      next();
    } catch (err: unknown) {
      console.error("Error Validate Request Midddeware:", err);
      return handleError(
        res,
        JOIVALIDATION.INTERNAL_SERVER_ERROR,
        req.body,
        {},
        _statuscode.ERROR,
        "Validation Error"
      );
    }
  };
};
