import { ProjectModel } from "../interfaces/project";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof ProjectModel {
  ProjectModel.init(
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
      startDate: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "start_date",
      },
      endDate: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "end_date",
      },
      tags: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      isArchive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false,
        field: "is_archived",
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
      organizationId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "organization_id",
      },
      assignUser: {
        type: DataTypes.ARRAY(DataTypes.INTEGER),
        allowNull: true,
        field: "assign_user",
      },
      language: {
        type: DataTypes.STRING(10),
        allowNull: true,
        field: "language",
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
      tableName: "project",
      timestamps: false,
    }
  );

  return ProjectModel;
}
