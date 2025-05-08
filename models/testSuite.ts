import { Sequelize, DataTypes } from "sequelize";
import { TestSuiteModel } from "../interfaces/testsuite";

export default function (sequelize: Sequelize): typeof TestSuiteModel {
  TestSuiteModel.init(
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
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      moduleId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "module_id",
        references: {
          model: "module",
          key: "id",
        },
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
      testsuiteIdentifier: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "testsuite_identifier",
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
      tableName: "test_suites",
      timestamps: false,
    }
  );

  return TestSuiteModel;
}
