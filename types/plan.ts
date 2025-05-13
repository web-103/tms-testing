export interface CreatePlanRequest {
  name: string;
  description?: string;
  numberOfQa: number;
  numberOfProject: number;
  numberOfTestCases: number;
  isActive?: boolean;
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
  roleId?: string
}

export interface UpdatePlanRequest {
  name?: string;
  description?: string;
  numberOfQa?: number;
}

export interface UpdatePlanStatus {
  isActive: boolean;
}
