export interface CreateRolePermissionRequest {
  roleId: number;
  permissionId: number;
  isActive?: boolean;
}

export interface UpdateRolePermissionRequest {
  isActive?: boolean;
}

export interface RolePermissionResponse {
  id: number;
  roleId: number;
  permissionId: number;
  isActive: boolean;
  createdAt: Date;
}

export interface PaginationParams {
  page?: number;
  size?: number;
  roleId?: number;
  permissionId?: number;
  isActive?: string;
  search?: string;
  sortby?: string;
  sortorder?: string;
}
