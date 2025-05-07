import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { _error, handleError } from "../utils/responseHandler";
import { User } from "../models111/users";
import { _statuscode } from "../utils/helper";
import { Permission } from "../models111/permissions";
import { RolePermission } from "../models111/RolePermission";
import { MIDDLEWARE, ROLE } from "../utils/constant";
import models from "../models/index";

// Extend Express Request interface to include `user`
declare module "express-serve-static-core" {
  interface Request {
    user?: {
      id: string;
      email: string;
      roleId: string;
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
        return _error(
          res,
          MIDDLEWARE.TOKEN_REQUIRED,
          _statuscode.UNAUTHORIZED,
          {}
        );
      }

      // Verify token validity
      let decoded: any;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET as string);
      } catch (err: any) {
        if (err.name === "TokenExpiredError") {
          return _error(
            res,
            MIDDLEWARE.TOKEN_EXPIRED,
            _statuscode.UNAUTHORIZED,
            {}
          );
        }
        return _error(
          res,
          MIDDLEWARE.INVALID_TOKEN,
          _statuscode.UNAUTHORIZED,
          {}
        );
      }

      // Fetch user from DB
      // const user = await User.findById(decoded.id);

      const user = await models.Users.findByPk(decoded.id);

      if (!user) {
        return _error(
          res,
          MIDDLEWARE.USER_NOT_FOUND,
          _statuscode.UNAUTHORIZED,
          {}
        );
      }

      // Attach user info to request object
      req.user = {
        id: user.id,
        email: user.email,
        roleId: user?.roleId?.toString(),
      };

      const isAdmin = await models.Roles.findOne({
        where: {
          id: user.roleId,
          deletedAt: null,
        },
      });
      return next();

      if (isAdmin.name === ROLE.SUPER_ADMIN) {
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
      const path = req.originalUrl;
      const permissionKey = `${path}`;

      const permission = await models.Permissions.findOne({
        where: {
          key: permissionKey,
          isActive: true,
          deletedAt: null,
        },
      });

      if (!permission) {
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
      return _error(
        res,
        MIDDLEWARE.AUTHENTICATION_ERROR,
        _statuscode.INTERNAL_SERVER_ERROR,
        {}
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
      console.log("req.path", req.path);
      const path = req.originalUrl;

      const permissionKey = `${method}_${path}`;

      console.log("method==> ", method);
      console.log("permissionKey==> ", permissionKey);

      const permission = await Permission.findOne({
        key: permissionKey,
        status: "Active",
        deletedAt: null,
      });

      console.log("permission==>", permission);

      // if (!permission) {
      //   return _error(
      //     res,
      //     MIDDLEWARE.PERMISSION_NOT_FOUND,
      //     _statuscode.FORBIDDEN,
      //     {}
      //   );
      // }

      // const rolePermission = await RolePermission.findOne({
      //   roleId: req.user.roleId,
      //   permissionId: permission._id,
      //   status: "Active",
      //   deletedAt: null,
      // });

      // if (!rolePermission) {
      //   return _error(res, MIDDLEWARE.FORBIDDEN, _statuscode.FORBIDDEN, {});
      // }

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
