export interface Project {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  isArchive?: boolean;
  createdBy: string;
  deletedAt?: Date;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags?: string[];
  assignUser?: string[];
  isArchive?: boolean;
  language?: string;
}
export interface UpdateProjectRequest {
  // name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags?: string[];
  isArchive?: boolean;
  removeUser?: string[];
  assignUser?: string[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  isArchive?: boolean;
  createdBy: string;
}

export interface ErrorResponse {
  message: string;
  errors?: { [field: string]: string }[];
}

// Query Params
export interface PaginationParams {
  offset?: number;
  limit?: number;
  page?: number;
  size?: number;
  isArchive?: boolean;
  tags?: string | string[];
  search?: string;
  sortby?: string;
  sortorder?: string;
  moduleId?: number;
  projectId?: number;
  clientId?: string;
  organizationId?: string
}
