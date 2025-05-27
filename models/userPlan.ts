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
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: "isActive",
        defaultValue: null,
      },
      planType: {
        type: DataTypes.ENUM("free", "trial", "paid"),
        allowNull: true,
        field: "plan_type",
        defaultValue: "free",
      },
      isPaid: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        field: "is_paid",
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
      tableName: "user_plans",
      timestamps: false,
    }
  );

  return UserPlanModel;
}
