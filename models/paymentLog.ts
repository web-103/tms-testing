import { PaymentLogModel } from "./../interfaces/paymentLog";
import { DataTypes, Sequelize } from "sequelize";

export default function (sequelize: Sequelize): typeof PaymentLogModel {
    PaymentLogModel.init(
        {
            id: {
                type: DataTypes.INTEGER,
                autoIncrement: true,
                primaryKey: true,
            },
            subscriptionId: {
                type: DataTypes.INTEGER,
                allowNull: false,
                field: "subscription_id",
                references: {
                    model: "subscriptions",
                    key: "id",
                },
            },
            transactionId: {
                type: DataTypes.STRING,
                allowNull: false,
                field: "transaction_id",
            },
            amount: {
                type: DataTypes.DECIMAL(10, 2),
                allowNull: false,
            },
            currency: {
                type: DataTypes.STRING(5),
                allowNull: false,
            },
            status: {
                type: DataTypes.ENUM("success", "failed"),
                allowNull: false,
            },
            paymentMethod: {
                type: DataTypes.STRING,
                allowNull: true,
                field: "payment_method",
            },
            createdAt: {
                allowNull: false,
                type: DataTypes.DATE,
                field: "created_at",
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        },
        {
            sequelize,
            tableName: "payment_logs",
            timestamps: false,
        }
    );

    return PaymentLogModel;
}
