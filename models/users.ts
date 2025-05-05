import { UserModel } from "../interfaces/users";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof UserModel {
  UserModel.init(
    {
      id: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
      },
      firstName: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "first_name",
      },
      lastName: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "last_name",
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      password: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      isVerified: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: "is_verified",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        field: "is_active",
      },
      roleId: {
        type: DataTypes.BIGINT,
        allowNull: false,
        field: "role_id",
        references: {
          model: "roles",
          key: "id",
        },
      },
      confirmationEmailToken: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "confirmation_email_token",
      },
      confirmationEmailTokenExpiry: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "confirmation_email_token_expiry",
      },
      resetPasswordToken: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "reset_password_token",
      },
      resetPasswordTokenExpiry: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "reset_password_token_expiry",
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
      tableName: "users",
      modelName: "UserModel",
      timestamps: false,
    }
  );

  return UserModel;
}
