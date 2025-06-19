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

export interface CreateTestRunnerTestCase {
  testRunnerId: number;
  testCaseId: number;
}

export interface CreateTestRunnerResultRequest {
  testRunnerId: number;
}

export interface UpdateTestCaseStatusRequest {
  id: number;
  status: "Published" | "Pass" | "Fail" | "Draft";
}
