// src/models/collection.model.ts
import { NotificationModel } from "../interfaces/notifications";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof NotificationModel {
  NotificationModel.init(
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      fromUserId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "from_user_id",
      },
      toUserId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "to_user_id",
      },
      defectId: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "defect_id",
      },
      notificationType: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "notification_type",
      },
      isRead: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: "is_read",
      },
      notificationMessage: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "notification_message",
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
      tableName: "notifications",
      timestamps: true,
    }
  );

  return NotificationModel;
}
