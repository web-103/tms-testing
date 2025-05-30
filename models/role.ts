import { RoleModel } from "../types/roles";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof RoleModel {
  RoleModel.init(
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
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: "is_active",
      },
      slug: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      organizationId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "organization_id",
      },
      createdBy: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "created_by",
        references: {
          model: "users",
          key: "id",
        },
      },
      displayLogin: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        field: "display_login",
      },
      displayRegister: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        field: "display_register",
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
      tableName: "roles",
      timestamps: false,
    }
  );

  return RoleModel;
}
