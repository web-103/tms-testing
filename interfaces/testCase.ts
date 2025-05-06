import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface ITestCase extends BaseModelAttributes {
  createdBy: number;
  description?: string;
  expectedOutcome: string;
  isActive: boolean;
  isCompleted: boolean;
  notes?: string;
  statusPriorityId: number;
  steps: number;
  tagsId: number;
  title: string;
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
  id: number | null;
  isActive: boolean | null;
  isCompleted: boolean | null;
  notes?: string | null;
  statusPriorityId: number | null;
  steps: number | null;
  tagsId: number | null;
  title: string | null;
  updatedAt: Date | null;
}
