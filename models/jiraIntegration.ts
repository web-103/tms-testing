import { JiraInteGrationModel } from '../interfaces/jiraInegration';
import { DataTypes, Sequelize } from 'sequelize';


export default function (sequelize: Sequelize): typeof JiraInteGrationModel {
    JiraInteGrationModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "user_id"
      },
      projectId:{
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "project_id"
      },
      jiraProjectId: {
        type: DataTypes.STRING,
        allowNull: true, 
        field: "jira_project_id"
      },
      jiraBaseUrl: {
        type: DataTypes.TEXT,
        allowNull: false,
        field: "jira_base_url"
      },
      jiraEmail: {
        type: DataTypes.TEXT,
        allowNull: false,
        field: "jira_email"
      },
      status:{
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: "status",
      },
      jiraApiToken: {
        type: DataTypes.TEXT,
        allowNull: false, 
        field: "jira_api_token"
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
      tableName: 'jira_integrations',
      modelName: "JiraModel",
      timestamps: false,
    }
  );

  return JiraInteGrationModel;
}
