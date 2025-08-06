// src/models/collection.model.ts
import { NotificationModel } from '../interfaces/notifications';
import { DataTypes, Sequelize } from 'sequelize';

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
      createdBy: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: "created_by",
      }
    },
    {
      sequelize,
      tableName: 'notifications',
      timestamps: true,
    }
  );

  return NotificationModel;
}