import { DataTypes, Sequelize } from 'sequelize';
import { CollectionEnvironmentModel } from "./../interfaces/collectionEnvironment"
export default function (sequelize: Sequelize): typeof CollectionEnvironmentModel {
    CollectionEnvironmentModel.init(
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
            keyValues: {
                type: DataTypes.JSON, // Use JSONB for PostgreSQL
                allowNull: true,
                field: 'key_values',
            },
            projectId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'project_id',
                references: {
                    model: 'projects', // Assumes 'projects' table exists
                    key: 'id',
                },
            },
            createdBy: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'created_by',
                references: {
                    model: 'users', // Assumes 'users' table exists
                    key: 'id',
                },
            },
            deletedAt: {
                type: DataTypes.DATE,
                allowNull: true,
                field: 'deleted_at',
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
        },
        {
            sequelize,
            tableName: 'collection_environment',
            timestamps: false,
            paranoid: true, // Enable soft deletes
            underscored: true, // Match field naming convention
        }
    );

    return CollectionEnvironmentModel
}