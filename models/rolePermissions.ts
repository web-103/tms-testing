import { RolePermissionModel } from "../interfaces/rolePermission";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof RolePermissionModel {
  RolePermissionModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },

      roleId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "role_id",
      },

      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        field: "is_active",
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
      permissionIds: {
        type: DataTypes.ARRAY(DataTypes.INTEGER),
        allowNull: true,
        defaultValue: [],
        field: "permission_ids"
      },

    },
    {
      sequelize,
      tableName: "roles_permissions",
      timestamps: false,
    }
  );

  return RolePermissionModel;
}
