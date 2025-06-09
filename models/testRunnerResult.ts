import { DataTypes, Sequelize } from 'sequelize';
import { Model } from 'sequelize';

export class TestRunnerResultModel extends Model { }

export default function (sequelize: Sequelize): typeof TestRunnerResultModel {
    TestRunnerResultModel.init(
        {
            id: {
                type: DataTypes.BIGINT,
                autoIncrement: true,
                primaryKey: true,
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
            testRunnerId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'test_runner_id',
                references: {
                    model: 'test_runners',
                    key: 'id',
                },
            },
            projectId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'project_id',
                references: {
                    model: 'project',
                    key: 'id',
                },
            },
            totalTestCase: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
                field: 'total_test_case',
            },
            passTestCase: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
                field: 'pass_test_case',
            },
            failedTestCase: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
                field: 'failed_test_case',
            },
            blockedTestCase: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
                field: 'blocked_test_case',
            },
            skippedTestCase: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
                field: 'skipped_test_case',
            },
            uniqueIdentifier: {
                type: DataTypes.STRING(50),
                allowNull: true,
                field: "unique_identifier",
                defaultValue: null,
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
                defaultValue: null,
                field: 'deleted_at',
            },
        },
        {
            sequelize,
            tableName: 'test_runner_result',
            timestamps: false,
        }
    );

    return TestRunnerResultModel;
}
