import { all } from 'axios';
import { DefectmangementModel } from './../interfaces/defectManagement';
import { DataTypes, Sequelize } from 'sequelize';
export default function (sequelize: Sequelize): typeof DefectmangementModel {
    return DefectmangementModel.init(
        {
            id: {
                type: DataTypes.BIGINT,
                autoIncrement: true,
                primaryKey: true,
            },
            title: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            status: {
                type: DataTypes.ENUM('New', 'In-progress', 'Retest', 'Closed'),
                defaultValue: 'New',
                allowNull: false,
            },
            description: {
                type: DataTypes.TEXT,
                allowNull: false,
            },
            severity: {
                type: DataTypes.ENUM('Minor', 'Major', 'Critical'),
                allowNull: true,
            },
            priority: {
                type: DataTypes.ENUM('Low', 'Medium', 'High'),
                allowNull: true,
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
            assigneeId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: "assignee_id",
                references: {
                    model: "users",
                    key: "id",
                },
            },
            reportedBy: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: "reported_by",
                references: {
                    model: "users",
                    key: "id",
                },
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
            indexing: {
                type: DataTypes.BIGINT,
                allowNull: false,
                defaultValue: 0,
            },
        }, {
        sequelize,
        tableName: 'defect_management',
        timestamps: false,
    });
}
