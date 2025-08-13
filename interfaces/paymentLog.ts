import { Model, Optional } from "sequelize";

export interface PaymentLogAttributes {
    id: string;
    subscriptionId: string;
    transactionId: string;
    amount: number;
    currency: string;
    status: "success" | "failed";
    paymentMethod?: string;
    createdAt?: Date;
}

export interface PaymentLogCreationAttributes
    extends Optional<PaymentLogAttributes, "id" | "paymentMethod" | "createdAt"> { }

export class PaymentLogModel
    extends Model<PaymentLogAttributes, PaymentLogCreationAttributes>
    implements PaymentLogAttributes {
    public id!: string;
    public subscriptionId!: string;
    public transactionId!: string;
    public amount!: number;
    public currency!: string;
    public status!: "success" | "failed";
    public paymentMethod?: string;
    public readonly createdAt!: Date;
}
