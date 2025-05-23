export interface TestCaseRequest {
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
  status?: "Published" | "Pass" | "Fail" | "Deprecated" | "Blocked";
  tagsId: number;
  createdBy: number;
}

export interface UpdateTestCaseRequest {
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
  status?: "Published" | "Pass" | "Fail" | "Deprecated" | "Blocked";
  statusPriorityId: number;
  tagsId: number |string;
  projectId: number;
  moduleId: number;
}

export interface GeneratedTestCaseRequest {
  title: string;
  description?: string;
  testCaseIdentifier?: string;
  testSuiteId: string;
  isActive?: boolean;
  isCompleted?: boolean;
  statusPriorityId: number;
  tagsId: number;
  createdBy: number;
  testCaseType: string;
  testCaseResult: string;
  testCodeResult: string;
}
