import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { _error, handleError } from "../utils/responseHandler";
import { User } from "../models111/users";
import { _statuscode } from "../utils/helper";
import { Permission } from "../models111/permissions";
import { RolePermission } from "../models111/RolePermission";
import { MIDDLEWARE, ROLE } from "../utils/constant";
import models from "../models/index";
import { Op } from "sequelize";

// Extend Express Request interface to include `user`
declare module "express-serve-static-core" {
  interface Request {
    user?: {
      id: string;
      email: string;
      roleId: string;
      isAdmin: boolean;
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

      req.user = {
        id: user.id,
        email: user.email,
        roleId: user?.roleId?.toString(),
        isAdmin: false 
      };


      const isAdmin = await models.Roles.findOne({
        where: {
          id: user.roleId,
          deletedAt: null,
        },
      });

      
      if(isAdmin.name === ROLE.SUPER_ADMIN){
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

      const path = req.originalUrl; 
      const segments = path.split('/').filter(Boolean); // ['api', 'users', 'delete-user', '16']
      
      // Try to match exact path
      const exactPath = path;
      
      let dynamicPath: string | null = null;
      const lastSegment = segments[segments.length - 1];
      
      if (!isNaN(Number(lastSegment))) {
        dynamicPath = '/' + segments.slice(0, -1).join('/') + '/:id';
      }
      
      // Check permission keys
      const conditions = [{ key: exactPath }];
      if (dynamicPath) {
        conditions.push({ key: dynamicPath });
      }
      
      
      const permissions = await models.Permissions.findAll({
        where: {
          isActive: true,
          deletedAt: null,
          [Op.or]: conditions
        }
      });
      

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
