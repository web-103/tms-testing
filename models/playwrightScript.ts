import { PlaywrightScriptModel } from "../interfaces/playwrightScript";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof PlaywrightScriptModel {
  PlaywrightScriptModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      createdBy: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "created_by",
        defaultValue: false,
        references: {
          key: "id",
          model: "users",
        },
      },
      fileName: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "file_name",
        defaultValue: null,
      },
      filePath: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
        field: "file_path",
      },
      isDeleted: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        field: "is_deleted",
      },
      language: {
        type: DataTypes.ENUM("JavaScript", "Python", "C#"),
        allowNull: true,
        field: "language",
        defaultValue: "Javascript",
      },
      projectId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "project_id",
        defaultValue: false,
      },
      script: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      title: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: null,
      },
      urlLink: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
        field: "url_link",
      },
      jiraTickets: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
        field: "jira_tickets",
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
      testCaseId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "test_case_id",
        defaultValue: false,
        references: {
          model: "test_cases",
          key: "id",
        },
      },
      scenario: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: [],
        field: "scenario",
      },
    },
    {
      sequelize,
      tableName: "playwright_script",
      timestamps: false,
    }
  );

  return PlaywrightScriptModel;
}
