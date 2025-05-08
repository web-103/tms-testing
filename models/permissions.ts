import { PermissionModel } from "../interfaces/permission";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof PermissionModel {
  PermissionModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      displayName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "display_name",
      },
      mainModule: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "main_module",
      },
      moduleName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "module_name",
      },
      routeName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "route_name",
      },
      subModuleName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: "sub_module_name",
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
      tableName: "permission",
      timestamps: false,
    }
  );

  return PermissionModel;
}
