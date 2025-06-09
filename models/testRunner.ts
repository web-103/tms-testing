import { DataTypes, Sequelize } from 'sequelize';
import { TestRunnerModel } from '../interfaces/testRunner';

export default function (sequelize: Sequelize): typeof TestRunnerModel {
    TestRunnerModel.init(
        {
            id: {
                type: DataTypes.BIGINT,
                autoIncrement: true,
                primaryKey: true,
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false,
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
            clientId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'client_id',
                references: {
                    model: 'users',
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
            uniqueIdentifier: {
                type: DataTypes.STRING(50),
                allowNull: true,
                field: "unique_identifier",
                defaultValue: null,
            },
            jiraTickets: {
                type: DataTypes.JSON,
                allowNull: true,
                defaultValue: [],
                field:'jira_tickets'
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
            tableName: 'test_runners',
            timestamps: false, // since you're manually handling timestamps
        }
    );

    return TestRunnerModel;
}
