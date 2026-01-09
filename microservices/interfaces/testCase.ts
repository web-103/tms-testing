import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";
import { testCaseStatusType } from "../types/testcase";

export interface ITestCase extends BaseModelAttributes {
  createdBy: number;
  description?: string;
  expectedOutcome: string;
  actualResult?: string;
  testCaseIdentifier?: string;
  isActive: boolean;
  isCompleted: boolean;
  moduleId: number;
  notes?: string;
  projectId: number;
  statusPriorityId: number;
  steps: number;
  tagsId: number;
  title: string;
  testCaseType: "MANUAL" | "AI" | "IMPORTED" | "AUTOMATED";
  oldTestCaseType?: "MANUAL" | "AI" | "IMPORTED" | "AUTOMATED";
  testCaseResult?: string;
  testCodeResult?: string;
  status: testCaseStatusType;
}

export type TestCaseAttributes = Optional<ITestCase, "id">;

export class TestCaseModel
  extends Model<ITestCase, TestCaseAttributes>
  implements ITestCase
{
  createdAt: Date | null;
  createdBy: number | null;
  deletedAt?: Date | null;
  description?: string | null;
  expectedOutcome: string | null;
  actualResult?: string;
  testCaseIdentifier?: string;
  id: number | null;
  isActive: boolean | null;
  isCompleted: boolean | null;
  moduleId: number | null;
  notes?: string | null;
  projectId: number | null;
  statusPriorityId: number | null;
  steps: number | null;
  tagsId: number | null;
  title: string | null;
  testCaseType!: "MANUAL" | "AI" | "IMPORTED" | "AUTOMATED";
  testCaseResult?: string;
  testCodeResult?: string;
  updatedAt: Date | null;
  status: testCaseStatusType;
}

export interface TestCaseWhereCondition {
  deletedAt?: null;
  [key: string]: any;
}

export interface CreateTestCaseResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}
export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}
// Basic interface for a test case summary (used in list view)
export interface TestCaseSummary {
  id: string;
  title: string;
  testCaseIdentifier: string;
}

export interface ListTestCasesResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    rows: TestCaseSummary[];
    pagination: PaginationMeta;
  };
  options: Record<string, unknown>;
}

export interface UpdateTestCaseResponse {
  status: number;
  success: boolean;
  message: string;
  data?:
    | {
        id: string;
        description: string | null;
        notes: string | null;
        steps: number;
        title: string;
        status: testCaseStatusType;
        createdBy: string;
        projectId: string;
        moduleId: string;
        expectedOutcome: string | null;
        actualResult: string | null;
        testCaseIdentifier: string;
        isActive: boolean;
        isCompleted: boolean;
        statusPriorityId: string | null;
        tagsId: string | null;
        testCaseType: "MANUAL" | "AI" | "IMPORTED" | "AUTOMATED";
        testCaseResult: string | null;
        testCodeResult: string | null;
        createdAt: string;
        updatedAt: string;
        deletedAt: string | null;
      }
    | Record<string, never>;
  options: Record<string, unknown>;
}

export interface DeleteTestCaseResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
  };
  options: Record<string, any>;
}

export interface TestCaseProject {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  tags: string | null;
  isArchive: boolean;
  createdBy: string;
  organizationId: string;
  assignUser: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface TestCaseModule {
  id: string;
  name: string;
  description: string;
  projectId: string;
  createdBy: string;
  moduleIdentifier: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  project: TestCaseProject;
}
export interface TestCasePriority {
  id: string;
  isActive: boolean;
  slug: string;
  value: string;
}

export interface TestCaseTag {
  id: string;
  isActive: boolean;
  slug: string | null;
  value: string;
}

export interface TestCaseImage {
  id: string;
  name: string;
  fileType: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestCaseData {
  id: string;
  createdBy: string;
  projectId: string;
  moduleId: string;
  description: string | null;
  notes: string | null;
  expectedOutcome: string | null;
  actualResult: string | null;
  testCaseIdentifier: string;
  isActive: boolean;
  isCompleted: boolean;
  statusPriorityId: string | null;
  steps: number;
  tagsId: string | null;
  title: string;
  testCaseType: "MANUAL" | "AI" | "IMPORTED" | "AUTOMATED";
  testCaseResult: string | null;
  testCodeResult: string | null;
  status: testCaseStatusType;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;

  modules: TestCaseModule;
  statusPriority?: TestCasePriority;
  tag?: TestCaseTag;
  testCaseImages?: TestCaseImage[];
}

export interface ViewTestCaseResponse {
  status: number;
  success: boolean;
  message: string;
  data: TestCaseData;
  options: Record<string, any>;
}

export interface GenerateTestCaseResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    bdd: {
      feature: string;
      scenarios: {
        name: string;
        given: string[];
        when: string[];
        then: string[];
      }[];
    };
    preview: string;
    code: string;
    raw_response: string;
  };
  options: Record<string, any>;
}

export interface GenerateTestCaseRequest {
  acceptance_criteria: string;
  language: string;
  tags?: string | null;
  bdd?: any;
  project_context: {
    moduleId?: string;
    project_id?: number;
    module_id?: number;
    project_name?: string;
    module_name?: string;
  };
}

export interface SaveGeneratedTestCaseResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}

export interface GenerateUIAutomationCodeResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    code: string;
    language: string;
    test_name: string;
    step_count: number;
  };
  options: Record<string, unknown>; // Empty object, but extendable if needed
}

export interface TestStep {
  action: string;
  selector: string;
  text?: string;
}

export interface GenerateUIAutomationCodeRequest {
  test_steps: TestStep[];
  test_name: string;
  language: string;
  page_url: string;
}

export interface AcceptanceTestCaseRequest {
  input: string;
}

export interface AcceptanceTestCaseResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    refined: string;
  };
  options: Record<string, unknown>;
}

export interface AcceptanceTestErrorResponse {
  status: number;
  success: false;
  message: string;
  error?: string | Record<string, any> | null;
  options?: Record<string, unknown>;
}

export interface DeleteTestCaseAttachementResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}
