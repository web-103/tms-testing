export interface testCaseRequest {
  title: string;
  description?: string;
  steps: number;
  notes?: string;
  expectedOutcome: string;
  isActive?: boolean;
  isCompleted?: boolean;
  statusPriorityId: number;
  tagsId: number;
  createdBy: number;
  projectId: number;
  moduleId: number;
}
