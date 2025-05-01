export interface Project {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  createdBy: string;
  deletedAt?: Date;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags?: string[];
}

export interface ProjectResponse {
  id: string;
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  createdBy: string;
}

// Query Params
export interface PaginationParams {
  offset?: number;
  limit?: number;
}

export interface ErrorResponse {
  message: string;
  errors?: { [field: string]: string }[];
}
