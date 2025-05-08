import { Request, Response, NextFunction } from "express";
import { Schema } from "joi";
import { JOIVALIDATION } from "../utils/constant";
import { _error } from "../utils/responseHandler";

export const validateRequest = (schema: Schema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { error, value } = schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: false,
        allowUnknown: false,
      });
      console.log("error ", error, value);

      if (error) {
        const errors = error.details.map((detail) => ({
          field: detail.context?.key || "unknown",
          message: detail.message.replace(/"/g, ""),
        }));

        return _error(res, JOIVALIDATION.VALIDATION_ERROR, 400, { errors });
      }
      req.body = value;

      next();
    } catch (err) {
      return _error(res, JOIVALIDATION.INTERNAL_SERVER_ERROR, 500, {});
    }
  };
};
