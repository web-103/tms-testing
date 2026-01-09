import { TestCaseModel } from "../interfaces/testCase";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof TestCaseModel {
  TestCaseModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      createdBy: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "created_by",
        references: {
          model: "users",
          key: "id",
        },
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
      moduleId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "module_id",
        references: {
          model: "modules",
          key: "id",
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      expectedOutcome: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "expected_outcome",
      },
      actualResult: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "actual_result",
      },
      testCaseIdentifier: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "test_case_identifier",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: true,
        field: "is_active",
      },
      isCompleted: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        field: "is_completed",
      },
      statusPriorityId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "status_priority_id",
        references: {
          model: "result_status",
          key: "id",
        },
      },
      steps: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },
      tagsId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "tags_id",
        references: {
          model: "tags",
          key: "id",
        },
      },
      title: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      testCaseType: {
        type: DataTypes.ENUM("MANUAL", "AI", "IMPORTED", "AUTOMATED"),
        allowNull: true,
        defaultValue: "MANUAL",
        field: "test_case_type",
      },
      oldTestCaseType: {
        type: DataTypes.ENUM("MANUAL", "AI", "IMPORTED", "AUTOMATED"),
        allowNull: true,
        defaultValue: "MANUAL",
        field: "old_test_case_type",
      },
      testCaseResult: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "test_case_result",
      },
      testCodeResult: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "test_code_result",
      },
      status: {
        type: DataTypes.ENUM(
          "Published",
          "Pass",
          "Fail",
          "Deprecated",
          "Blocked",
          "Skipped",
          "Draft"
        ),
        allowNull: false,
        defaultValue: "Published",
        field: "status",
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
      tableName: "test_case",
      timestamps: false,
    }
  );
  return TestCaseModel;
}
