// src/models/collection.model.ts
import { CollectionModel } from "../interfaces/collection";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof CollectionModel {
  CollectionModel.init(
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
        field: "project_id",
        references: {
          model: "project",
          key: "id",
        },
      },
      createdBy: {
        type: DataTypes.BIGINT,
        field: "created_by",
      },
      githubRepo: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "github_repo",
      },
      githubSourceBranch: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "github_sourcebranch",
      },
      githubBranch: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "github_branch",
      },
      githubTokenResponse: {
        type: DataTypes.JSON,
        allowNull: true,
        field: "github_token_response",
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        field: "created_at",
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "deleted_at",
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        field: "updated_at",
      },
      githubRepo: {
        type: DataTypes.STRING,
        allowNull: true,
        field: 'github_repo',
      },
      githubSourceBranch: {
        type: DataTypes.STRING,
        allowNull: true,
        field: 'github_sourcebranch',
      },
      githubBranch: {
        type: DataTypes.STRING,
        allowNull: true,
        field: 'github_branch',
      },
      githubTokenResponse: {
        type: DataTypes.STRING,
        allowNull: true,
        field: 'github_token_response',
      },
    },
    {
      sequelize,
      tableName: "collections",
      timestamps: false,
    }
  );

  return CollectionModel;
}
