export type testCaseStatusType =
  | "Published"
  | "Pass"
  | "Fail"
  | "Deprecated"
  | "Blocked"
  | "Draft";
export interface TestCaseRequest {
  title: string;
  description?: string;
  steps: number;
  notes?: string;
  expectedOutcome: string;
  actualResult?: string;
  testCaseIdentifier?: string;
  moduleId: string;
  isActive?: boolean;
  isCompleted?: boolean;
  statusPriorityId: number;
  status?: testCaseStatusType;
  tagsId: number | undefined | string;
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
  isActive?: boolean;
  isCompleted?: boolean;
  status?: testCaseStatusType;
  statusPriorityId: number;
  tagsId: number | string;
  projectId: number;
  moduleId: number;
}

export interface GeneratedTestCaseRequest {
  title: string;
  description?: string;
  testCaseIdentifier?: string;
  moduleId: string;
  isActive?: boolean;
  isCompleted?: boolean;
  statusPriorityId: number;
  tagsId: number;
  createdBy: number;
  testCaseType: string;
  testCaseResult: string;
  testCodeResult: string;
}
