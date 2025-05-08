import { PlanModel } from "../interfaces/plan";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof PlanModel {
  PlanModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: "is_active",
        defaultValue: null,
      },
      numberOfQa: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "number_of_qa",
        defaultValue: 0,
      },
      numberOfProject: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "number_of_project",
        defaultValue: 0,
      },
      numberOfTestCases: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "number_of_testcases",
        defaultValue: 0,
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
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "created_at",
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        field: "updated_at",
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "deleted_at",
      },
    },
    {
      sequelize,
      tableName: "plan",
      timestamps: false,
    }
  );

  return PlanModel;
}
