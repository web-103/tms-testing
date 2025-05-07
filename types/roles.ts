import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IRole extends BaseModelAttributes {
  name: string;
  description?: string | null;
  isActive: boolean;
}

export enum EntityStatus {
  ACTIVE = "Active",
  INACTIVE = "Inactive",
}

// Create the User model class
export type RoleAttributes = Optional<IRole, "id">;

export class RoleModel extends Model<IRole, RoleAttributes> implements IRole {
  id: number;
  name: string | null;
  description?: string | null;
  isActive: boolean | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  deletedAt?: Date | null;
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
  isArchive?: Boolean;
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
  permissionId: string;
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
  permissionId: string;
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
  permissionId: string | Permission;
  status: EntityStatus;
  createdAt: Date;
}
