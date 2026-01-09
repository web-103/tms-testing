import { UserPlanModel } from "../interfaces/userPlan";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof UserPlanModel {
  UserPlanModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "user_id",
      },
      planId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "plan_id",
      },
      numberOfDays: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "number_of_days",
      },
      numberOfQa: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "number_of_qa",
        defaultValue: 0,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: "isActive",
        defaultValue: null,
      },
      subscriptionId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "subscription_id",
        references: {
          model: "subscriptions",
          key: "id",
        },
      },
      planName: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      planFeatures: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: {},
      },
      planStatus: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: "active",
        field: "plan_status",
      },
      planPrice: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: "plan_price",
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
      accessModules: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: {},
        field: "access_modules",
      },
    },
    {
      sequelize,
      tableName: "user_plans",
      timestamps: false,
    }
  );

  return UserPlanModel;
}
