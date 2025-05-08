export interface testCaseRequest {
  title: string;
  description?: string;
  steps: number;
  notes?: string;
  expectedOutcome: string;
  actualResult?: string;
  testCaseIdentifier?: string;
  testSuiteId: string;
  isActive?: boolean;
  isCompleted?: boolean;
  statusPriorityId: number;
  tagsId: number;
  createdBy: number;
  // projectId: number;
  // moduleId: number;
}

export interface updateTestCaseRequest {
  title: string;
  description?: string;
  steps: number;
  notes?: string;
  expectedOutcome: string;
  actualResult?: string;
  testCaseIdentifier?: string;
  testSuiteId: string;
  isActive?: boolean;
  isCompleted?: boolean;
  statusPriorityId: number;
  tagsId: number;
  projectId: number;
  moduleId: number;
}
