import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IRole extends BaseModelAttributes {
  description?: string | null;
  isActive: boolean;
  name: string;
  slug?: string;
  displayLogin?: boolean;
  displayRegister?: boolean;
  createdBy?: string | null;
  organizationId: string;
}

export enum EntityStatus {
  ACTIVE = "Active",
  INACTIVE = "Inactive",
}

// Create the User model class
export type RoleAttributes = Optional<IRole, "id">;

export class RoleModel extends Model<IRole, RoleAttributes> implements IRole {
  createdAt: Date | null;
  deletedAt?: Date | null;
  description?: string | null;
  id: number;
  isActive: boolean | null;
  name: string | null;
  createdBy: string | null;
  slug: string | null;
  updatedAt: Date | null;
  displayLogin?: boolean;
  displayRegister?: boolean;
  organizationId: string;
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateProjectRequest {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags?: string[];
  isArchive?: boolean;
}
export interface RoleResponse {
  id: string;
  name: string;
  description?: string;
  isActive?: boolean;
  createdAt: Date;
}

// // Base types
// Permission Types

export interface CreatePermissionRequest {
  name: string;
  key: string;
  description?: string;
  method?: string;
}

export interface UpdatePermissionRequest {
  name?: string;
  key?: string;
  description?: string;
  status?: EntityStatus;
  method?: string;
}

export interface PermissionResponse {
  id: string;
  name: string;
  key: string;
  description?: string;
  status: EntityStatus;
  createdAt: Date;
}

// // Role Types
export interface Role {
  id?: string;
  name: string;
  description?: string;
  status?: EntityStatus;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export interface RoleResponse {
  id: string;
  name: string;
  description?: string;
  status: EntityStatus;
  createdAt: Date;
}

// RolePermission Types
export interface RolePermission {
  id?: string;
  roleId: string;
  permissionIds: string;
  status?: EntityStatus;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

// Query Params
export interface PaginationParams {
  offset?: number;
  limit?: number;
  page?: number;
  size?: number;
  isActive?: string;
  method?: string;
  search?: string;
  sortby?: string;
  sortorder?: string;
}

export interface AssignPermissionRequest {
  roleId: string;
  permissionIds: string;
}

export interface UpdateRolePermissionRequest {
  status?: EntityStatus;
}

export interface Permission {
  id?: string;
  name: string;
  key: string;
  description?: string;
  status?: EntityStatus;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export interface RolePermissionResponse {
  id: string;
  roleId: string;
  permissionIds: string | Permission;
  status: EntityStatus;
  createdAt: Date;
}
