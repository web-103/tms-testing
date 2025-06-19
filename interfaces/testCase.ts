import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";
import { testCaseStatusType } from "types/testcase";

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
  testCaseType: "MANUAL" | "AI" | "IMPORTED";
  testCaseResult?: string;
  testCodeResult?: string;
  status:
    | "Published"
    | "Pass"
    | "Fail"
    | "Deprecated"
    | "Blocked"
    | "Skipped"
    | "Draft";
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
  testCaseType!: "MANUAL" | "AI" | "IMPORTED";
  testCaseResult?: string;
  testCodeResult?: string;
  updatedAt: Date | null;
  status: testCaseStatusType;
}

export interface TestCaseWhereCondition {
  deletedAt?: null;
  [key: string]: any;
}
