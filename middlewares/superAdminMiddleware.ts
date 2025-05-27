import { Request, Response, NextFunction } from "express";
import {  MIDDLEWARE, USERTYPES } from "../utils/constant";
import { _statuscode } from "../utils/helper";
import { handleError } from "../utils/responseHandler";

export const validateSuperAdminRequest = () => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.user.userType !== USERTYPES.SUPER_ADMIN) {
        return handleError(
          res,
          MIDDLEWARE.SUPER_ADMIN_ONLY,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          MIDDLEWARE.SUPER_ADMIN_ONLY
        );
      }
      next();
    } catch (error) {
      console.error("Error checking plan feature permission", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  };
};
