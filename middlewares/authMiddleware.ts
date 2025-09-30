import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { handleError } from "../utils/responseHandler";
import { _statuscode } from "../utils/helper";
import { CONSTANT, MIDDLEWARE, USERTYPES } from "../utils/constant";
import models from "../models/index";
import { UserTypes } from "../interfaces/users";
import { Op } from "sequelize";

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
      githubToken?: string;
      azureToken?: string;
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
      const user = await models.Users.findByPk(decoded.id);

      req.user = {
        id: user.id,
        email: user.email,
        roleId: user?.roleId?.toString(),
        isAdmin: false,
        userType: user?.userType,
        organizationId: user?.organizationId,
        githubToken: user?.githubToken || null,
        azureToken: user?.azureToken || null,
      };

      if (user.userType !== USERTYPES.SUPER_ADMIN) {
        let clientId = decoded.id;

        if (user.userType !== USERTYPES.CLIENT_ADMIN) {
          const checkIfClientIsSuperAdmin = await models.Users.findOne({
            where: {
              id: user.clientId,
            },
          });

          if (checkIfClientIsSuperAdmin.userType === USERTYPES.SUPER_ADMIN) {
            return next();
          }

          const findClient = await models.Users.findOne({
            attributes: ["id", "clientId"],
            where: {
              organizationId: user.organizationId,
              deletedAt: null,
              userType: USERTYPES.CLIENT_ADMIN,
            },
          });
          if (findClient.userType === USERTYPES.SUPER_ADMIN) {
            return;
          }
          clientId = +findClient.id;
        }

        const checkUserPlan = await models.Users.findByPk(clientId, {
          include: [
            {
              model: models.UserPlans,
              as: "userPlans",
              required: false,
              where: {
                isActive: true,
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
          order: [
            [{ model: models.UserPlans, as: "userPlans" }, "createdAt", "DESC"],
          ],
        });

        const now = new Date();

        let activePlan = null;
        for (const plan of checkUserPlan.userPlans) {
          const createdAt = new Date(plan.createdAt);
          const numberOfDays = Number(plan.numberOfDays || 0);

          const expiryDate = new Date(createdAt);
          expiryDate.setDate(expiryDate.getDate() + numberOfDays);

          const isExpired = now > expiryDate;

          if (isExpired) {
            await models.UserPlans.update(
              { planStatus: "expired" },
              { where: { id: +plan.id, planStatus: { [Op.ne]: "pending" } } }
            );

            const ignoredPatterns: (string | RegExp)[] = [
              "/api/v1/permissions/getRolePermission/me",
              "/api/v1/notification/unread-count",
              "/api/v1/plans",
              "/api/v1/login",
              "/api/v1/users/changePassword",
              /^\/api\/v1\/users(\/\d+)?$/,
              /^\/api\/v1\/users\/update-user\/\d+$/,
              /^\/api\/v1\/users\/subscription\/\d+(\?.*)?$/,
              "/api/v1/subscription/createSubscription",
            ];

            const isIgnored = ignoredPatterns.some((pattern) =>
              pattern instanceof RegExp
                ? pattern.test(req.originalUrl)
                : req.originalUrl === pattern
            );
            if (!isIgnored) {
              if (!activePlan) {
                return handleError(
                  res,
                  CONSTANT.PLAN.PLAN_EXPIRED,
                  req.body,
                  {},
                  _statuscode.PLAN_EXPIRED,
                  MIDDLEWARE.USER_NOT_FOUND
                );
              }
            }
          } else if (plan.isActive) {
            activePlan = plan;
            break;
          }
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

      if (
        !user.userType ||
        user.userType === undefined ||
        user.userType === null
      ) {
        return handleError(
          res,
          CONSTANT.USER.USER_NOT_FOUND,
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
