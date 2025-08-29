import { DefectmangementModel } from "./../interfaces/defectManagement";
import { DataTypes, Sequelize } from "sequelize";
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
        type: DataTypes.ENUM("New", "In-progress", "Retest", "Closed", "Fixed"),
        defaultValue: "New",
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      severity: {
        type: DataTypes.ENUM("Minor", "Major", "Critical"),
        allowNull: true,
      },
      priority: {
        type: DataTypes.ENUM("Low", "Medium", "High"),
        allowNull: true,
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
      assignUser: {
        type: DataTypes.BIGINT,
        allowNull: true,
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
      environment: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      defectIdentifier: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "defect_identifier",
      },
      attachments: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
        defaultValue: [],
      },
      testCaseId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "test_case_id",
        defaultValue: null,
        references: {
          model: "test_cases",
          key: "id",
        },
      },
      isReopened: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: "is_reopened",
      },
      indexing: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "indexing",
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
      tableName: "defect_management",
      timestamps: false,
    }
  );
}
