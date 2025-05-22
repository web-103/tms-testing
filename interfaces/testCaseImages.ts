import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface ITestCaseImages extends BaseModelAttributes {
  name: string;
  testCaseId: number;
  fileType?: string;
}

export type TestCaseImageAttributes = Optional<ITestCaseImages, "id">;

export class TestCaseImageModel
  extends Model<ITestCaseImages, TestCaseImageAttributes>
  implements ITestCaseImages
{
  createdAt: Date | null;
  deletedAt?: Date | null;
  id: number | null;
  updatedAt: Date | null;
  name: string | null;
  testCaseId: number | null;
  fileType: string | null;
}
