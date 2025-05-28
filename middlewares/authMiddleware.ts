import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { _error, handleError } from "../utils/responseHandler";
import { _statuscode } from "../utils/helper";
import { CONSTANT, MIDDLEWARE, USERTYPES } from "../utils/constant";
import models from "../models/index";
import { Op } from "sequelize";
import { UserTypes } from "../interfaces/users";

// Extend Express Request interface to include `user`
declare module "express-serve-static-core" {
  interface Request {
    user?: {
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
      const token =
        authHeader && authHeader.startsWith("Bearer ")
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

      const user = await models.Users.findByPk(decoded.id);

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

      // return next();

      const fullPath = req.originalUrl;
      const pathWithoutQuery = fullPath.split("?")[0];
      const segments = pathWithoutQuery.split("/").filter(Boolean); // ['api', 'users', '16']

      // helper to trim a trailing slash
      const normalize = (p: string) => p.replace(/\/$/, "");

      const exactPath = normalize(pathWithoutQuery);
      let dynamicPath: string | null = null;
      const lastSegment = segments[segments.length - 1];

      if (!isNaN(Number(lastSegment))) {
        dynamicPath = "/" + segments.slice(0, -1).join("/") + "/:id";
        dynamicPath = normalize(dynamicPath);
      }

      if (dynamicPath == "/api/users/tags" || exactPath == "/api/users/tags") {
      }
      const conditions = [{ routeName: exactPath }];
      if (dynamicPath) {
        conditions.push({ routeName: dynamicPath });
      }

      console.log("conditions", conditions);

      // const permissions = await models.Permissions.findAll({
      //   logging: console.log,
      //   where: {
      //     deletedAt: null,
      // [Op.or]: conditions.map((c) => ({
      //   routeName: { [Op.iLike]: c.routeName },
      // })),
      //   },
      // include: [
      //   {
      //     model: models.RolePermissions,
      //     required: true,
      //     where: {
      //       deletedAt: null,
      //       // roleId: isAdmin.id,
      //     },
      //   },
      // ],
      // });

      // const permissions = await models.Permissions.findAll({
      //   where: {
      //     routeName: "/api/v1/users",
      //     deletedAt: null,
      //   },
      // });

      // const permissions = await models.Permissions.findAll({
      //   where: {
      //     routeName: {
      //       [Op.iLike]: "/api/v1/users",
      //     },
      //     deletedAt: null,
      //   },
      // });

      const permissions = await models.Permissions.findAll({
        where: {
          deletedAt: null,
          [Op.or]: conditions.map((c) => ({
            routeName: {
              [Op.iLike]: c.routeName,
            },
          })),
        },
        include: [
          {
            model: models.RolePermissions,
            required: true,
            where: {
              deletedAt: null,
              roleId: req.user.roleId,
            },
          },
        ],
      });

      // console.log("permissions", permissions);

      if (!permissions || permissions.length === 0) {
        return handleError(
          res,
          MIDDLEWARE.UNAUTHORIZED,
          req.body,
          {},
          _statuscode.BAD_REQUEST,
          MIDDLEWARE.UNAUTHORIZED
        );
      }
      next();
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
        return _error(
          res,
          MIDDLEWARE.UNAUTHORIZED,
          _statuscode.UNAUTHORIZED,
          {}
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
      return _error(
        res,
        MIDDLEWARE.AUTHORIZATION_ERROR,
        _statuscode.INTERNAL_SERVER_ERROR,
        {}
      );
    }
  };
};
