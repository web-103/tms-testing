import { Request, Response } from "express";
import { User } from "../models111/users";
import {
  _error,
  _success,
  handleError,
  handleSuccess,
} from "../utils/responseHandler";
import { _getError, _statuscode } from "../utils/helper";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { AUTH, CONSTANT } from "../utils/constant";
import { getPagination, getPaginationData } from "../utils/pagination";
import models from "../models/index";

/**
 * Create a new user with:
 * - Auto-generated password (returned in response)
 * - Hashed password stored in DB
 * - role: 'user'
 */
export const createUser = async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, roleId, phoneNumber } = req.body;

    const existingUser = await models.Users.findOne({
      where: {
        email: email,
      },
    });

    if (existingUser) {
      return handleError(
        res,
        CONSTANT.USER.USER_ALREADY_EXISTS,
        req.body,
        {},
        _statuscode.BAD_REQUEST,
        "Create User Admin"
      );
    }

    const generatedPassword = crypto.randomBytes(6).toString("hex"); 
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(generatedPassword, salt);
    const clientId = req.user.id; 

    const newUser = await models.Users.create({
      firstName,
      lastName,
      email,
      phoneNumber,
      password: hashedPassword,
      roleId,
      clientId
    });

    await newUser.save();

    return handleSuccess(
      res,
      CONSTANT.USER.USER_CREATION_SUCCESS,
      newUser,
      {},
      _statuscode.SUCCESS,
      "Create User admin"
    );
  } catch (error) {
    return handleError(
      res,
      AUTH.INTERNAL_SERVER_ERROR,
      req.body,
      {},
      _statuscode.INTERNAL_SERVER_ERROR,
      "Create User Admin"
    );
  }
};

// /**
//  * Update an existing user
//  * @param req Request object with user ID in params and update data in body
//  * @param res Response object
//  */
// export const updateUser = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     const { firstName, lastName, isActive, roleId } = req.body;

//     const userToUpdate = await User.findById(id);
//     if (!userToUpdate) {
//       return handleError(
//         res,
//         "User not Found",
//         req.body,
//         {},
//         _statuscode.BAD_REQUEST,
//         "AuthModule"
//       );
//     }

//     // Update allowed fields
//     if (firstName) userToUpdate.firstName = firstName;
//     if (lastName) userToUpdate.lastName = lastName;
//     if (typeof isActive === "boolean") userToUpdate.isActive = isActive;

//     // userToUpdate.updated_at = new Date();
//     await userToUpdate.save();

//     const userResponse = {
//       id: userToUpdate._id,
//       firstName: userToUpdate.firstName,
//       lastName: userToUpdate.lastName,
//       email: userToUpdate.email,
//       isVerified: userToUpdate.isVerified,
//       isActive: userToUpdate.isActive,
//       roleId: userToUpdate.roleId,
//       // updated_at: userToUpdate.updated_at,
//     };

//     return handleSuccess(
//       res,
//       "USER_UPDATE_SUCCESS",
//       userResponse,
//       {},
//       _statuscode.SUCCESS,
//       "Update User"
//     );
//   } catch (error) {
//     console.error("Error updating user:", error);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.body,
//       {},
//       _statuscode.INTERNAL_SERVER_ERROR,
//       "AuthModule"
//     );
//   }
// };

// /**
//  * Soft delete a user (set deleted_at timestamp)
//  * @param req Request object with user ID in params
//  * @param res Response object
//  */
// export const deleteUser = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;

//     // Find user by ID and check if already deleted
//     const user = await User.findOne({
//       _id: id,
//       deleted_at: null,
//     });

//     if (!user) {
//       return _error(
//         res,
//         USER.USER_NOT_FOUND_OR_ALREADY_DELETED,
//         _statuscode.NOT_FOUND,
//         {}
//       );
//     }

//     // Perform soft delete
//     // user.deleted_at = new Date();
//     user.isActive = false;
//     await user.save();

//     handleSuccess(
//       res,
//       "USER_DELETE_SUCCESS",
//       {},
//       {},
//       _statuscode.SUCCESS,
//       "User Delete"
//     );
//   } catch (error) {
//     console.error("Error deleting user:", error);
//     return handleError(
//       res,
//       _getError(error),
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "AuthModule"
//     );
//   }
// };

// /**
//  * Get a single user by ID
//  * @param req Request object with user ID in params
//  * @param res Response object
//  */
// export const getUser = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;

//     // Find user by ID (excluding deleted users)
//     const user = await User.findOne({
//       _id: id,
//       deleted_at: null,
//     }).select("-password -confirmationEmailToken -resetPasswordToken");

//     if (!user) {
//       return handleError(
//         res,
//         "User Not Found",
//         req.body,
//         {},
//         _statuscode.BAD_REQUEST,
//         "AuthModule"
//       );
//     }

//     // Prepare response
//     const userResponse = {
//       id: user._id,
//       firstName: user.firstName,
//       lastName: user.lastName,
//       email: user.email,
//       isVerified: user.isVerified,
//       isActive: user.isActive,
//       roleId: user.roleId,
//       // created_at: user.created_at,
//       // updated_at: user.updated_at,
//     };

//     handleSuccess(
//       res,
//       "USER_FETCH_SUCCESS",
//       userResponse,
//       {},
//       _statuscode.SUCCESS,
//       "Get User"
//     );
//   } catch (error) {
//     console.error("Error fetching user:", error);
//     return handleError(
//       res,
//       AUTH.INTERNAL_SERVER_ERROR,
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "AuthModule"
//     );
//   }
// };

// /**
//  * Get all users with pagination
//  * @param req Request object with optional query params (page, limit)
//  * @param res Response object
//  */
// export const getAllUsers = async (req: Request, res: Response) => {
//   try {
//     // Pagination parameters
//     const { page, size } = req.query;
//     const { limit, offset } = getPagination(+page, +size);

//     // Filter (excluding deleted users)
//     const filter = { deleted_at: null };

//     // Get users (excluding sensitive fields)
//     const users = await User.find(filter)
//       .select("-password -confirmationEmailToken -resetPasswordToken")
//       .skip(offset)
//       .limit(limit)
//       .sort({ created_at: -1 });

//     // Get total count for pagination info
//     const totalUsers = await User.countDocuments(filter);

//     // Prepare response
//     const usersResponse = users.map((user) => ({
//       id: user._id,
//       firstName: user.firstName,
//       lastName: user.lastName,
//       email: user.email,
//       isVerified: user.isVerified,
//       isActive: user.isActive,
//       roleId: user.roleId,
//       // created_at: user.created_at,
//       // updated_at: user.updated_at,
//     }));

//     handleSuccess(
//       res,
//       "USER_FETCH_SUCCESS",
//       getPaginationData(
//         { count: totalUsers, rows: usersResponse },
//         +page,
//         limit
//       ),
//       {},
//       _statuscode.SUCCESS,
//       "Get Users list"
//     );
//   } catch (error) {
//     console.error("Error fetching users:", error);
//     return handleError(
//       res,
//       _getError(error),
//       req.body,
//       {},
//       _statuscode.SERVER_ERROR,
//       "AuthModule"
//     );
//   }
// };
