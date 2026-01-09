import { PlaywrightScriptTestHistoryModel } from "../interfaces/playwrightScriptTestHistory";
import { DataTypes, Sequelize } from "sequelize";

export default function (
  sequelize: Sequelize
): typeof PlaywrightScriptTestHistoryModel {
  PlaywrightScriptTestHistoryModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      playwrightScriptTestIds: {
        type: DataTypes.ARRAY(DataTypes.BIGINT),
        allowNull: false,
        field: "playwright_script_test_ids",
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
      totalTestCase: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: "total_test_case",
      },
      passTestCase: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: "pass_test_case",
      },
      failedTestCase: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: "failed_test_case",
      },
      skippedTestCase: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: "skipped_test_case",
      },
      createdBy: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "created_by",
        references: {
          key: "id",
          model: "users",
        },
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
      filePath: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: "file_path",
      },
    },
    {
      sequelize,
      tableName: "playwright_script_test_histories",
      timestamps: false,
    }
  );

  return PlaywrightScriptTestHistoryModel;
}
