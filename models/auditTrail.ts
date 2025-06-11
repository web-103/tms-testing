import { AuditTrailModel } from "../interfaces/auditTrail";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof AuditTrailModel {
  AuditTrailModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      actionType: {
        type: DataTypes.ENUM("changeEmail", "deleteUser", "AITestCaseError"),
        allowNull: false,
        field: "action_type",
      },
      actionMadeBy: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "action_made_by",
      },
      actionTakenFor: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "action_taken_for",
      },
      oldEmail: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "old_email",
      },
      newEmail: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "new_email",
      },
      actionReason: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "action_reason",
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
      tableName: "audit_trail",
      modelName: "AuditTrailModel",
      timestamps: false,
    }
  );

  return AuditTrailModel;
}
