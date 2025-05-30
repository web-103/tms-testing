import { TagsModel } from "../interfaces/tags";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof TagsModel {
  TagsModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: true,
        field: "is_active",
      },
      slug: {
        type: DataTypes.STRING(25),
        allowNull: true,
      },
      value: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        field: "created_at",
      },
      organizationId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "organization_id",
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
      tableName: "tags",
      timestamps: false,
    }
  );

  return TagsModel;
}
