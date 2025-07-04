import { Model } from "sequelize";

export class TestRunnerModel extends Model {
  public id!: number;
  public name!: string;
  public projectId!: number;
  public clientId!: number;
  public createdAt!: Date;
  public updatedAt!: Date;
  public deletedAt!: Date | null;
}

export interface TestRunnerRequest {
  name: string;
  projectId: number;
  testCaseIds: number[];
  jiraTickets: string[];
}

export interface CreateTestRunnerResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    uniqueIdentifier: string;
    jiraTickets: string[];
    id: number;
    name: string;
    projectId: number;
    clientId: number;
    createdBy: number;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
  };
  options: Record<string, unknown>;
}

export interface UpdateTestRunnerResponse {
  status: number; 
  success: boolean;  
  message: string;  
  data: {
    id: number;
    name: string;
    projectId: number | string;  
    clientId: number | string;
    createdBy: number | string;
    uniqueIdentifier: string;
    jiraTickets: string[];
    createdAt: string; 
    updatedAt: string;
    deletedAt: string | null;
  };
  options: {};
}

export interface DeleteTestRunnerResponse {
  status: number;  
  success: boolean;  
  message: string;  
  data: {};
  options: {};
}

export interface TestRunnerModelAttributes {
  id: number;
  name: string;
  projectId: number;
  clientId: number;
  createdBy: number;
  uniqueIdentifier: string | null;
  jiraTickets: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface GetTestRunnersResponse {
  status: number;
  success: boolean;
  message: string;
  data: TestRunnerModelAttributes[];
  options: {};
}

export interface GetTestRunnerDetailsResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: number;
    name: string;
    projectId: number;
    clientId: number;
    createdAt: string;
    updatedAt: string;
    testCaseIds: number[];
    createdBy: string;
    jiraTickets: string[];
  };
  options: {};
}

export interface AssignTestRunnerTestCasesResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: number;
    testCaseId: number;
    testRunnerId: number;
    createdBy: number;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    testCaseStatus: string;
  };
  options: {};
}

export interface GetTestRunnerWithTestCasesResponse {
  status: number;
  success: boolean;
  message: string;
  data: TestRunnerTestCaseResponse[];
  options: Record<string, any>;
}

interface TestRunnerTestCaseResponse {
  id: number;
  testRunnerId: number;
  testCaseId: number;
  createdBy: number;
  testCaseStatus: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  TestCaseModel: TestCaseModel;
  TestRunnerTestCaseHistory: TestRunnerTestCaseHistory[];
  latestHistory: TestRunnerTestCaseHistory[];
}

interface TestCaseModel {
  id: string;
  testCaseIdentifier: string;
  title: string;
}

interface TestRunnerTestCaseHistory {
  id: string;
  testRunnerTestCaseId: string;
  testRunnerId: string;
  testCaseId: number;
  comment: string;
  attachments: string[];
  isSave: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface UpdateTestCaseStatusResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: number;
    testRunnerId: number;
    testCaseId: number;
    createdBy: number;
    testCaseStatus: 'Published' | 'Pass' | 'Fail' | 'Blocked' | 'Skipped';
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
  };
  options: Record<string, any>;
}

export interface CreateTestRunnerResultResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
    createdBy: string;
    testRunnerId: string;
    projectId: string;
    totalTestCase: number;
    passTestCase: number;
    failedTestCase: number;
    blockedTestCase: number;
    skippedTestCase: number;
    uniqueIdentifier: string;
    createdAt: string;
    updatedAt: string; 
    deletedAt: string | null;
  };
  options: Record<string, any>;
}


export interface GetTestRunnerResultByIdResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
    createdBy: string;
    testRunnerId: string;
    projectId: string;
    totalTestCase: number;
    passTestCase: number;
    failedTestCase: number;
    blockedTestCase: number;
    skippedTestCase: number;
    uniqueIdentifier: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;

    TestRunnerModel: {
      id: number;
      name: string;
      uniqueIdentifier: string;
    };

    project: {
      id: string;
      name: string;
      description: string;
    };

    user: {
      id: string;
      firstName: string;
      lastName: string;
    };

    notRunTestcase: number;

    testCases: {
      id: number;
      testCaseId: number;
      testCaseStatus: string;
      testCase: {
        id: string;
        title: string;
        description: string;
        testCaseIdentifier: string;
      };
      createdAt: string;
      updatedAt: string;
      testrunnerTestCaseHistory: {
        id: string;
        testRunnerTestCaseId: string;
        testRunnerId: string;
        testCaseId: number;
        comment: string | null;
        attachments: string[];
        isSave: boolean;
        createdAt: string;
        updatedAt: string;
        deletedAt: string | null;
      }[];
    }[];

    totalTestCases: number;
  };
  options: Record<string, any>;
}

export interface GetTestRunnerResultListResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    rows: TestRunnerResultItem[];
    pagination: {
      totalItems: number;
      totalPages: number;
      currentPage: number;
      perPage: number;
    };
  };
  options: Record<string, any>;
}

export interface TestRunnerResultItem {
  id: string;
  createdBy: string;
  testRunnerId: string;
  projectId: string;
  totalTestCase: number;
  passTestCase: number;
  failedTestCase: number;
  blockedTestCase: number;
  skippedTestCase: number;
  uniqueIdentifier: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  TestRunnerModel: {
    id: number;
    name: string;
    uniqueIdentifier: string;
  };
  notRunTestcase: number;
}

export interface DeleteTestRunnerResultResponse {
  status: number;  
  success: boolean;  
  message: string;  
  data: {};
  options: {};
}

export interface CreateTestRunnerTestCaseHistoryResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
    testRunnerTestCaseId: string;
    testRunnerId: string;
    testCaseId: number;
    comment: string;
    attachments: string[];
    isSave: boolean;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
  };
  options: Record<string, any>;
}

export interface CreateTestRunnerTestCaseHistoryRequest {
  testRunnerTestCaseId: string;
  testRunnerId: string;
  testCaseId: string;
  comment?: string;
  existingUrls?: string | string[]; 
}


export interface CreateTestRunnerTestCase {
  testRunnerId: number;
  testCaseId: number;
}

export interface CreateTestRunnerResultRequest {
  testRunnerId: number;
  timeZone?: string;
}

export interface UpdateTestCaseStatusRequest {
  id: number;
  status: "Published" | "Pass" | "Fail" | "Draft";
}
