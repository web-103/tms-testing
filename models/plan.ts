import { PlanModel } from "../interfaces/plan";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof PlanModel {
  PlanModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        field: "is_active",
        defaultValue: null,
      },
      features: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: {},
      },
      numberOfQa: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: "number_of_qa",
        defaultValue: 0,
      },
      numberOfDays: {
        type: DataTypes.BIGINT,
        allowNull: true,
      },
      organizationId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "organization_id",
      },
      slug: {
        type: DataTypes.STRING(25),
        allowNull: true,
      },
      billingCycle: {
        type: DataTypes.STRING(25),
        allowNull: true,
        field: "billing_cycle",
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
      price: {
        type: DataTypes.STRING(100),
        allowNull: true,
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
      stripePriceId: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: "stripe_price_id",
      },
      accessModules: {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: {},
        field: "access_modules",
      },
    },
    {
      sequelize,
      tableName: "plan",
      timestamps: false,
    }
  );

  return PlanModel;
}
