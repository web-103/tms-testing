import { DataTypes, Sequelize } from "sequelize";
import { TestRunnerTestCaseHistoryModel } from "../interfaces/testRunnerTestCaseHistory";

export default function (
  sequelize: Sequelize
): typeof TestRunnerTestCaseHistoryModel {
  TestRunnerTestCaseHistoryModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      testRunnerTestCaseId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "test_runner_test_case_id",
        references: {
          model: "test_runner_test_cases",
          key: "id",
        },
      },
      testCaseStatus: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "test_case_status",
        defaultValue: "Published",
      },
      testRunnerId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "test_runner_id",
        references: {
          model: "test_runners",
          key: "id",
        },
      },
      testCaseId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "test_case_id",
        references: {
          model: "test_cases",
          key: "id",
        },
      },
      comment: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      attachments: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: true,
        defaultValue: [],
      },
      isSave: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        field: "is_save",
        defaultValue: false,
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
      tableName: "test_runner_test_cases_history",
      timestamps: false,
    }
  );

  return TestRunnerTestCaseHistoryModel;
}
