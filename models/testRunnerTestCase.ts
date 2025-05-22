import { DataTypes, Sequelize } from 'sequelize';
import { TestRunnerTestCaseModel } from '../interfaces/testRunnerTestCase';

export default function (sequelize: Sequelize): typeof TestRunnerTestCaseModel {
    TestRunnerTestCaseModel.init(
        {
            id: {
                type: DataTypes.BIGINT,
                autoIncrement: true,
                primaryKey: true,
            },
            testRunnerId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'test_runner_id',
                references: {
                    model: 'test_runners',
                    key: 'id',
                },
            },
            testCaseId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'test_case_id',
                references: {
                    model: 'test_cases',
                    key: 'id',
                },
            },
            createdBy: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'created_by',
                references: {
                    model: 'users',
                    key: 'id',
                },
            },
            testCaseStatus: {
                type: DataTypes.STRING,
                allowNull: false,
                field: 'test_case_status',
                defaultValue: "Published"
            },
            createdAt: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
                field: 'created_at',
            },
            updatedAt: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
                field: 'updated_at',
            },
            deletedAt: {
                type: DataTypes.DATE,
                allowNull: true,
                field: 'deleted_at',
            },
        },
        {
            sequelize,
            tableName: 'test_runner_test_cases',
            timestamps: false, // manually handling created_at/updated_at
        }
    );

    return TestRunnerTestCaseModel;
}
