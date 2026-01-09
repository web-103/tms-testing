import { PlaywrightScriptTestModel } from "../interfaces/playwrightScriptTest";
import { DataTypes, Sequelize } from "sequelize";

export default function (
  sequelize: Sequelize
): typeof PlaywrightScriptTestModel {
  PlaywrightScriptTestModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      playwrightScriptId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "playwright_script_id",
      },
      action: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      selector: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: true,
      },
      assertOption: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: true,
        field: "assert_option",
      },
      isDeleted: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: "is_deleted",
        defaultValue: null,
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
      tableName: "playwright_script_tests",
      timestamps: false,
    }
  );

  return PlaywrightScriptTestModel;
}
