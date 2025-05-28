export interface CreateRolePermissionRequest {
  roleId: number;
  permissionIds: number;
  isActive?: boolean;
}

export interface UpdateRolePermissionRequest {
  isActive?: boolean;
  permissionIds: number;
}

export interface RolePermissionResponse {
  id: number;
  roleId: number;
  permissionIds: number;
  isActive: boolean;
  createdAt: Date;
}

export interface PaginationParams {
  page?: number;
  size?: number;
  roleId?: number;
  permissionIds?: number;
  isActive?: string;
  search?: string;
  sortby?: string;
  sortorder?: string;
}
