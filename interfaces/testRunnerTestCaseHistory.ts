import { Model } from "sequelize";

export class TestRunnerTestCaseHistoryModel extends Model {
  public id!: number;
  public testRunnerTestCaseId!: number;
  public testRunnerId!: number;
  public testCaseId!: number;
  public comment!: string | null;
  public attachments!: string[] | null;
  public isSave!: boolean
  public createdAt!: Date;
  public updatedAt!: Date;
  public deletedAt!: Date | null;
}
