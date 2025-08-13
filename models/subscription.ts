import { SubscriptionModel } from "../interfaces/subscription";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof SubscriptionModel {
  SubscriptionModel.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "user_id"
      },
      planId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "plan_id"
      },
      stripeSubscriptionId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "stripe_subscription_id",
      },
      startDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: "start_date",
      },
      endDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        field: "end_date",
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      autoRenew: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: "auto_renew",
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
      stripeSessionId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "stripe_session_id",
      },
    },
    {
      sequelize,
      tableName: "subscriptions",
      timestamps: false,
    }
  );

  return SubscriptionModel;
}
