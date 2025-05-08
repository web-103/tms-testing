import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface ITestSuite extends BaseModelAttributes {
  name: string;
  description?: string | null;
  moduleId: number;
  createdBy: number;
  testsuite_identifier?: string;
}

export type TestSuiteAttributes = Optional<ITestSuite, "id">;

export class TestSuiteModel
  extends Model<ITestSuite, TestSuiteAttributes>
  implements ITestSuite
{
  id: number;
  name: string;
  description?: string | null;
  moduleId: number;
  createdBy: number;
  testsuite_identifier?: string
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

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
