
export interface CreateRoleSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
  };
  options: Record<string, unknown>;
}

export interface RoleItem {
  id: string;
  name: string;
  createdAt: string;
}

export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}

export interface GetRolesSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    rows?: RoleItem[];
    pagination?: PaginationMeta;
  };
  options: Record<string, unknown>;
}

export interface UpdateRoleSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: string;
  options: Record<string, unknown>;
}

export interface DeleteRoleSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}

export interface RoleItem {
  id: string;
  name: string;
  slug: string;
}

export interface ListRolesResponse {
  status: number;
  success: boolean;
  message: string;
  data: RoleItem[];
  options: Record<string, unknown>;
}

export interface RoleById {
  id: string;
  name: string;
}

export interface GetRoleByIdResponse {
  status: number;
  success: boolean;
  message: string;
  data: RoleById;
  options: Record<string, unknown>;
}
