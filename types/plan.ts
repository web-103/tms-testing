import { UserTypes } from "../interfaces/users";

export interface CreatePlanRequest {
  name: string;
  description?: string;
  numberOfDays: number;
  numberOfQa: number;
  isActive?: boolean;
  features?: JSON;
  price?: string;
}

export interface PlanResponse {
  name?: string;
  description?: string;
  numberOfQa?: number;
  createdBy: string;
  isActive?: boolean;
}

export interface PaginationParams {
  offset?: number;
  limit?: number;
  page?: number;
  size?: number;
  isActive?: string;
  name?: string;
  numberOfQa?: number;
  createdBy?: string;
  search?: string;
  sortby?: string;
  sortorder?: string;
  isCompleted?: string;
  project?: string;
  module?: string;
  testSuite?: string;
  roleId?: string;
  userType?: UserTypes;
  from?: number;
  isAi?: string;
  projectId?: string;
  clientId?: string;
  status?: string;
  type?: string;
  defect?: string;
  moduleId?: string[];
}

export interface UpdatePlanRequest {
  name?: string;
  description?: string;
  numberOfQa?: number;
  numberOfDays?: number;
  features?: JSON;
  price?: string;
  accessModules?: JSON;
}

export interface UpdatePlanStatus {
  isActive: boolean;
}
