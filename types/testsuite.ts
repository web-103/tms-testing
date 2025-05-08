export interface TestSuiteRequest {
  name: string;
  description?: string;
  moduleId: number;
}

export interface TestSuiteResponse {
  id: number;
  name: string;
  description?: string | null;
  moduleId: number;
  createdBy: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export interface UpdateTestSuiteRequest {
  name?: string;
  description?: string;
  moduleId?: number;
}
