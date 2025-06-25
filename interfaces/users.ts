import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IUser extends BaseModelAttributes {
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  password: string | null;
  phoneNumber: string;
  clientId: string;
  isVerified: boolean;
  isActive: boolean;
  roleId: number;
  verificationToken?: string | null;
  verificationTokenExpiry?: Date | null;
  forgotToken?: string | null;
  forgotTokenExpiry?: Date | null;
  uniqueIdentifier?: string | null;
  userType?: string | null;
  companyName?: string;
  industry?: string | null;
  socketId?: string | null;
  organizationId?: string | null;
  planType?: PlanTypes | null;
}

export type UserAttributes = Optional<IUser, "id">;

export class UserModel extends Model<IUser, UserAttributes> implements IUser {
  id: number;
  firstName?: string | null;
  lastName?: string | null;
  email: string;
  password: string | null;
  phoneNumber: string;
  clientId: string;
  isVerified: boolean;
  isActive: boolean;
  roleId: number;
  verificationToken?: string | null;
  verificationTokenExpiry?: Date | null;
  forgotToken?: string | null;
  forgotTokenExpiry?: Date | null;
  userType?: UserTypes | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  deletedAt?: Date | null;
  uniqueIdentifier?: string | null;
  companyName?: string;
  industry?: string | null;
  planType?: PlanTypes | null;
  socketId?: string | null;
  organizationId?: string | null;
}

export type UserTypes = "super_admin" | "client_admin" | "qa_user" | "admin";
export type PlanTypes = "free" | "paid";


export interface AuthUser {
  id: string;
  email: string;
  roleId: string;
  isAdmin: boolean;
  userType: string | null;
  organizationId: string;
}

export interface UpdateUser {
  userType: UserTypes;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  companyName: string;
  industry: string;
  planId: string;
  email: string;
  roleId: string;
  isActive: boolean;
  oldEmail:string
}