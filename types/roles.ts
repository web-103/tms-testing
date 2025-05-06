// Base types
export type EntityStatus = "Active" | "Inactive";

// Permission Types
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

// Role Types
export interface Role {
  id?: string;
  name: string;
  description?: string;
  status?: EntityStatus;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export interface CreateRoleRequest {
  name: string;
  description?: string;
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
  status?: EntityStatus;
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

export interface AssignPermissionRequest {
  roleId: string;
  permissionId: string;
}

export interface UpdateRolePermissionRequest {
  status?: EntityStatus;
}

export interface RolePermissionResponse {
  id: string;
  roleId: string;
  permissionId: string | Permission;
  status: EntityStatus;
  createdAt: Date;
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
