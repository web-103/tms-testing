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
        allowNull: true,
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
        allowNull: true,
        defaultValue: false,
        field: "is_verified",
      },
      planType: {
        type: DataTypes.ENUM("free", "paid"),
        allowNull: true,
        field: "plan_type",
        defaultValue: "free",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: true,
        field: "is_active",
      },
      roleId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: "role_id",
        references: {
          model: "roles",
          key: "id",
        },
      },
      userType: {
        type: DataTypes.ENUM("super_admin", "client_admin", "qa_user", "admin"),
        allowNull: true,
        field: "user_type",
      },
      phoneNumber: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "phone_number",
      },
      clientId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "client_id",
      },
      verificationToken: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "verification_token",
      },
      verificationTokenExpiry: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "verification_token_expiry",
      },
      forgotToken: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "forgot_token",
      },
      forgotTokenExpiry: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "forgot_token_expiry",
      },
      uniqueIdentifier: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: "unique_identifier",
        defaultValue: null,
      },
      companyName: {
        type: DataTypes.STRING,
        allowNull: false,
        field: "company_name",
      },
      industry: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "industry",
      },
      socketId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "socket_id",
        defaultValue: null,
      },
      organizationId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "organization_id",
      },
      signInType: {
        type: DataTypes.ENUM("manual", "by_invite"),
        allowNull: true,
        field: "sign_in_type",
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
      stripeCustomerId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "stripe_customer_id",
        defaultValue: null,
      },
      githubToken: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "github_token",
        defaultValue: null,
      },
      githubWorkFlowId: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "github_workflow_id",
        defaultValue: null,
      },
      azureToken: {
        type: DataTypes.STRING,
        allowNull: true,
        field: "azure_token",
        defaultValue: null,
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
