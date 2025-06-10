import { ApiRequestModel } from './../interfaces/apiRequest';
import { DataTypes, Sequelize } from 'sequelize';
export default function (sequelize: Sequelize): typeof ApiRequestModel {
    return ApiRequestModel.init(
        {
            id: {
                type: DataTypes.BIGINT,
                autoIncrement: true,
                primaryKey: true,
            },
            name: {
                type: DataTypes.STRING,
                allowNull: true,
            },
            method: {
                type: DataTypes.ENUM('GET', 'POST', 'PUT', 'DELETE', 'PATCH'),
                allowNull: false,
            },
            url: {
                type: DataTypes.TEXT,
                allowNull: false,
            },
            headers: {
                type: DataTypes.JSON,
                allowNull: true,
            },
            body: {
                type: DataTypes.JSON,
                allowNull: true,
            },
            script: {
                type: DataTypes.JSON,
                allowNull: true,
            },
            collectionId: {
                type: DataTypes.BIGINT,
                allowNull: false,
                references: {
                    model: 'collections',
                    key: 'id',
                },
                field: 'collection_id',
            },
            responseBody: {
                type: DataTypes.JSON,  // or DataTypes.JSON if supported
                allowNull: true,
                field: "response_body"
            },
            responseStatus: {
                type: DataTypes.INTEGER,
                allowNull: true,
                field: "response_status"
            },
            responseTime: {
                type: DataTypes.INTEGER,
                allowNull: true,
                field: "response_time"
            },
            responseSize: {
                type: DataTypes.INTEGER,
                allowNull: true,
                field: "response_size"
            },
            createdBy: {
                type: DataTypes.BIGINT,
                allowNull: false,
                field: 'created_by',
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
            isSave: {
                type: DataTypes.BOOLEAN,  // or DataTypes.JSON if supported
                allowNull: false,
                field: "is_save",
                defaultValue: false
            },
        }, {
        sequelize,
        tableName: 'api_requests',
        timestamps: false,
    });
}
