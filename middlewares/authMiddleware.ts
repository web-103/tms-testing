import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { _error, handleError } from "../utils/responseHandler";
import { _statuscode } from "../utils/helper";
import { CONSTANT, MIDDLEWARE, USERTYPES } from "../utils/constant";
import models from "../models/index";
import { UserTypes } from "../interfaces/users";

// Extend Express Request interface to include `user`
declare module "express-serve-static-core" {
  interface Request {
    user?: {
      organizationId: string;
      id: string;
      email: string;
      roleId: string;
      isAdmin: boolean;
      userType: UserTypes;
    };
  }
}

/**
 * Authentication middleware to protect routes via JWT
 */
export const authenticate = () => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Extract bearer token
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;

      if (!token) {
        return handleError(
          res,
          MIDDLEWARE.TOKEN_REQUIRED,
          req.body,
          {},
          _statuscode.UNAUTHORISED,
          MIDDLEWARE.TOKEN_REQUIRED
        );
      }

      // Verify token validity
      let decoded: any;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET as string);
      } catch (err: any) {
        if (err.name === "TokenExpiredError") {
          return handleError(
            res,
            MIDDLEWARE.TOKEN_EXPIRED,
            req.body,
            {},
            _statuscode.UNAUTHORISED,
            MIDDLEWARE.TOKEN_EXPIRED
          );
        }
        return handleError(
          res,
          MIDDLEWARE.INVALID_TOKEN,
          req.body,
          {},
          _statuscode.UNAUTHORISED,
          MIDDLEWARE.INVALID_TOKEN
        );
      }

      // To check user plan
      const user = await models.Users.findByPk(decoded.id, {
        include: [
          {
            model: models.UserPlans,
            as: "userPlans",
            required: false,
            where: {
              deletedAt: null,
            },
            include: [
              {
                model: models.Plan,
                as: "plan",
                required: false,
                where: {
                  deletedAt: null,
                },
              },
            ],
          },
        ],
      });

      if (
        user.userType == USERTYPES.CLIENT_ADMIN &&
        user.userPlans.length > 0
      ) {
        const now = new Date();

        const activePlan = user.userPlans.find((plan) => {
          const createdAt = new Date(plan.createdAt);
          const numberOfDays = Number(plan.numberOfDays || 0);

          const expiryDate = new Date(createdAt);
          expiryDate.setDate(expiryDate.getDate() + numberOfDays);

          const isExpired = now > expiryDate;

          return plan.isActive && !isExpired;
        });

        if (!activePlan) {
          return handleError(
            res,
            CONSTANT.PLAN.PLAN_EXPIRED,
            req.body,
            {},
            _statuscode.UNAUTHORISED,
            MIDDLEWARE.USER_NOT_FOUND
          );
        }
      }

      if (!user) {
        return handleError(
          res,
          MIDDLEWARE.USER_NOT_FOUND,
          req.body,
          {},
          _statuscode.UNAUTHORISED,
          MIDDLEWARE.USER_NOT_FOUND
        );
      } else if (!user.isActive) {
        return handleError(
          res,
          CONSTANT.AUTH.USER_NOT_ACTIVE,
          req.body,
          {},
          _statuscode.UNAUTHORISED,
          MIDDLEWARE.UNAUTHORIZED
        );
      }

      if (user.userType === USERTYPES.QA) {
        const userData = await models.Users.findByPk(user.clientId);
        if (!userData.isActive) {
          return handleError(
            res,
            CONSTANT.AUTH.CLIENT_DEACTIVATE_QA,
            req.body,
            {},
            _statuscode.UNAUTHORISED,
            MIDDLEWARE.UNAUTHORIZED
          );
        }
      }
      req.user = {
        id: user.id,
        email: user.email,
        roleId: user?.roleId?.toString(),
        isAdmin: false,
        userType: user?.userType,
        organizationId: user?.organizationId,
      };

      if (
        !user.userType ||
        user.userType === undefined ||
        user.userType === null
      ) {
        return handleError(
          res,
          "User role not found",
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          ""
        );
      }

      if (user.userType == "super_admin") {
        req.user.isAdmin = true;
        return next();
      }

      if (!req.user) {
        return handleError(
          res,
          MIDDLEWARE.UNAUTHORIZED,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          MIDDLEWARE.UNAUTHORIZED
        );
      }
      return next();
    } catch (err) {
      console.error("Authentication error:", err);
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

/**
 * Middleware to authorize user based on role's permissions
 */
export const authorize = () => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return handleError(
          res,
          MIDDLEWARE.UNAUTHORIZED,
          {},
          {},
          _statuscode.BAD_REQUEST,
          MIDDLEWARE.UNAUTHORIZED
        );
      }

      // Dynamically construct the key: METHOD + PATH
      const method = req.method.toUpperCase();
      const path = req.originalUrl;

      const permissionKey = `${method}_${path}`;

      console.log("method==> ", method);
      console.log("permissionKey==> ", permissionKey);

      next();
    } catch (err) {
      console.error("Authorization error:", err);
      return handleError(
        res,
        MIDDLEWARE.AUTHORIZATION_ERROR,
        {},
        {},
        _statuscode.BAD_REQUEST,
        MIDDLEWARE.AUTHORIZATION_ERROR
      );
    }
  };
};
