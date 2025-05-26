import { Model } from 'sequelize';

export class TestRunnerTestCaseModel extends Model {
    public id!: number;
    public testRunnerId!: number;
    public testCaseId!: number;
    public createdAt!: Date;
    public updatedAt!: Date;
    public deletedAt!: Date | null;
}
