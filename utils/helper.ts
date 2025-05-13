import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { IUser } from "../models111/users";
import { Op } from "sequelize";
import { IUser as IUserNew } from "../interfaces/users";

interface AuthData {
  [key: string]: any; // You can be more specific based on the structure of your data
}

export enum SortOrder {
  ASC = "ASC",
  DESC = "DESC",
}

export const _statuscode: Record<string, number> = {
  CREATED: 201,
  SUCCESS: 200,
  BAD_REQUEST: 400,
  UNAUTHORISED: 401,
  VALIDATION_ERROR: 422,
  SERVER_ERROR: 500,
  EXPIRED_STATUS_CODE: 410,
  NO_CONTENT: 204,
  NOT_FOUND: 404,
};

export const _getError = (error: any): string => {
  let message: string = error;
  if (error instanceof Error || error instanceof TypeError) {
    message = error.message;
  } else if (
    ["SequelizeDatabaseError", "SequelizeUniqueConstraintError"].includes(
      error.name
    )
  ) {
    message = error.original.sqlMessage;
  } else if (error.name === "SequelizeCustomError") {
    message = error.errors[0].message;
  } else if (error.name === "SequelizeValidationError") {
    message = error.errors[0].message;
  } else if (error.ret_msg) {
    message = error.ret_msg;
  }
  return message;
};

export const generateRandomToken = (): string => {
  return randomBytes(25).toString("hex");
};

export const generateToken = (user: IUser): string => {
  console.log("user.roleId", user.roleId);
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      roleId: user.roleId._id,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

// Generate JWT token
export const _generateToken = (user: IUserNew): string => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      roleId: user.roleId,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

export const hashPassword = async (plainPassword: string): Promise<string> => {
  const saltRounds = 10; // Adjust cost factor as needed
  return await bcrypt.hash(plainPassword, saltRounds);
};

export const comparePassword = async (oldPassword, newPassword) => {
  return await bcrypt.compare(oldPassword, newPassword);
};

export const verifyPassword = async (
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> => {
  try {
    return await bcrypt.compare(plainPassword, hashedPassword);
  } catch (error) {
    console.error("Error verifying password:", error);
    return false;
  }
};

export const createSearchCondition = <T>(
  search: string,
  searchFields: any
): { [key: string]: any } => {
  const searchLower = search.toLowerCase();
  return {
    [Op.or]: searchFields.map((field) => ({
      [field]: {
        [Op.iLike]: `%${searchLower}%`,
      },
    })),
  };
};
