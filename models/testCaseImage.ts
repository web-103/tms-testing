import { TestCaseImageModel } from "../interfaces/testCaseImages";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof TestCaseImageModel {
  TestCaseImageModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      testCaseId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "test_case_id",
        references: {
          key: "id",
          model: "test_case",
        },
      },
      fileType: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "file_type",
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
      tableName: "test_cases_images",
      timestamps: false,
    }
  );

  return TestCaseImageModel;
}
