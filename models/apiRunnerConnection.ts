import { DataTypes, Sequelize, Model } from "sequelize";
import { ApiRunnerConnectionModel } from "../interfaces/apiRunnerConnection";

export default function (
  sequelize: Sequelize
): typeof ApiRunnerConnectionModel {
  ApiRunnerConnectionModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "user_id",
      },
      collectionId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "collection_id",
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
      connectionType: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "connection_type",
      },
      azureProjectId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "azure_project_id",
      },
      azureRepoName: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "azure_repo_name",
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        field: "created_at",
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        field: "updated_at",
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "deleted_at",
      },
    },
    {
      sequelize,
      tableName: "api_runner_connection",
      timestamps: false,
    }
  );

  return ApiRunnerConnectionModel;
}
