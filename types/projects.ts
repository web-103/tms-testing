import { string } from "joi";

export interface Project {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  isArchive?: Boolean;
  createdBy: string;
  deletedAt?: Date;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags?: string[];
  isArchive?: Boolean;
}
export interface UpdateProjectRequest {
  // name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags?: string[];
  isArchive?: Boolean;
}

export interface ProjectResponse {
  id: string;
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  tags: string[];
  isArchive?: Boolean;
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
  moduleId?:number
  projectId?:number
}
