import { Request, Response } from "express";
import { User } from "../models/users";
import { _error, _success } from "../utils/responseHandler";
import { _statuscode } from "../utils/helper";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { USER } from "../utils/constant";

/**
 * Create a new user with:
 * - Auto-generated password (returned in response)
 * - Hashed password stored in DB
 * - role: 'user'
 */
export const createUser = async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, roleId } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return _error(res, USER.USER_ALREADY_EXISTS, _statuscode.BAD_REQUEST, {});
    }

    // Generate random 12-character password
    const generatedPassword = crypto.randomBytes(6).toString("hex"); // 12-character password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(generatedPassword, salt);

    // Create new user with verified status
    const newUser = new User({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      isVerified: true,
      isActive: true,
      roleId,
    });

    await newUser.save();

    const userResponse = {
      id: newUser._id,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      email: newUser.email,
      generatedPassword, // Only time this will be returned
      isVerified: newUser.isVerified,
      isActive: newUser.isActive,
      roleId: newUser.roleId,
      // created_at: newUser.created_at,
    };

    return _success(
      res,
      USER.USER_CREATION_SUCCESS,
      _statuscode.CREATED,
      userResponse
    );
  } catch (error) {
    return _error(
      res,
      USER.USER_CREATION_FAILED,
      _statuscode.INTERNAL_SERVER_ERROR,
      {}
    );
  }
};

/**
 * Update an existing user
 * @param req Request object with user ID in params and update data in body
 * @param res Response object
 */
export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { firstName, lastName, isActive, roleId } = req.body;
    const requestingUser = req.user;

    const userToUpdate = await User.findById(id);
    if (!userToUpdate) {
      return _error(res, USER.USER_NOT_FOUND, _statuscode.NOT_FOUND, {});
    }

    // Update allowed fields
    if (firstName) userToUpdate.firstName = firstName;
    if (lastName) userToUpdate.lastName = lastName;
    if (typeof isActive === "boolean") userToUpdate.isActive = isActive;

    // userToUpdate.updated_at = new Date();
    await userToUpdate.save();

    const userResponse = {
      id: userToUpdate._id,
      firstName: userToUpdate.firstName,
      lastName: userToUpdate.lastName,
      email: userToUpdate.email,
      isVerified: userToUpdate.isVerified,
      isActive: userToUpdate.isActive,
      roleId: userToUpdate.roleId,
      // updated_at: userToUpdate.updated_at,
    };

    return _success(
      res,
      USER.USER_UPDATED_SUCCESSFULLY,
      _statuscode.OK,
      userResponse
    );
  } catch (error) {
    console.error("Error updating user:", error);
    return _error(
      res,
      USER.USER_UPDATE_FAILED,
      _statuscode.INTERNAL_SERVER_ERROR,
      {}
    );
  }
};

/**
 * Soft delete a user (set deleted_at timestamp)
 * @param req Request object with user ID in params
 * @param res Response object
 */
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Find user by ID and check if already deleted
    const user = await User.findOne({
      _id: id,
      deleted_at: null,
    });

    if (!user) {
      return _error(
        res,
        USER.USER_NOT_FOUND_OR_ALREADY_DELETED,
        _statuscode.NOT_FOUND,
        {}
      );
    }

    // Perform soft delete
    // user.deleted_at = new Date();
    user.isActive = false;
    await user.save();

    return _success(res, USER.USER_DELETED_SUCCESSFULLY, _statuscode.OK, {
      // deleted_at: user.deleted_at,
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    return _error(
      res,
      USER.USER_DELETION_FAILED,
      _statuscode.INTERNAL_SERVER_ERROR,
      {}
    );
  }
};

/**
 * Get a single user by ID
 * @param req Request object with user ID in params
 * @param res Response object
 */
export const getUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Find user by ID (excluding deleted users)
    const user = await User.findOne({
      _id: id,
      deleted_at: null,
    }).select("-password -confirmationEmailToken -resetPasswordToken");

    if (!user) {
      return _error(res, USER.USER_NOT_FOUND, _statuscode.NOT_FOUND, {});
    }

    // Prepare response
    const userResponse = {
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      isVerified: user.isVerified,
      isActive: user.isActive,
      roleId: user.roleId,
      // created_at: user.created_at,
      // updated_at: user.updated_at,
    };

    return _success(
      res,
      USER.USER_FETCHED_SUCCESSFULLY,
      _statuscode.OK,
      userResponse
    );
  } catch (error) {
    console.error("Error fetching user:", error);
    return _error(
      res,
      USER.USER_FETCH_FAILED,
      _statuscode.INTERNAL_SERVER_ERROR,
      {}
    );
  }
};

/**
 * Get all users with pagination
 * @param req Request object with optional query params (page, limit)
 * @param res Response object
 */
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    // Pagination parameters
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    // Filter (excluding deleted users)
    const filter = { deleted_at: null };

    // Get users (excluding sensitive fields)
    const users = await User.find(filter)
      .select("-password -confirmationEmailToken -resetPasswordToken")
      .skip(skip)
      .limit(limit)
      .sort({ created_at: -1 });

    // Get total count for pagination info
    const totalUsers = await User.countDocuments(filter);
    const totalPages = Math.ceil(totalUsers / limit);

    // Prepare response
    const usersResponse = users.map((user) => ({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      isVerified: user.isVerified,
      isActive: user.isActive,
      roleId: user.roleId,
      // created_at: user.created_at,
      // updated_at: user.updated_at,
    }));

    return _success(res, USER.USERS_FETCHED_SUCCESSFULLY, _statuscode.OK, {
      users: usersResponse,
      pagination: {
        total: totalUsers,
        totalPages,
        currentPage: page,
        perPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    return _error(
      res,
      USER.USERS_FETCH_FAILED,
      _statuscode.INTERNAL_SERVER_ERROR,
      {}
    );
  }
};
