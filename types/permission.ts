// Base types

// Permission Types
export interface Permission {
  id?: string;
  name: string;
  key: string;
  description?: string;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

export interface CreatePermissionRequest {
  displayName: string;
  mainModule: string;
  moduleName: string;
  routeName: string;
  subModuleName: string;
}

export interface UpdatePermissionRequest {
  name?: string;
  key?: string;
  description?: string;
  isActive?: boolean;
  method?: string;
}

export interface PermissionResponse {
  id: string;
  name: string;
  key: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
}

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
