import { Model, Optional } from "sequelize";

export interface SubscriptionAttributes {
  id: number;
  userId: number;
  planId: number;
  stripeSubscriptionId?: string;
  startDate: string;
  endDate: string;
  status: "active" | "canceled" | "expired";
  autoRenew: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
  stripeSessionId?: string;
}

export interface SubscriptionCreationAttributes
  extends Optional<SubscriptionAttributes, "id" | "stripeSubscriptionId" | "deletedAt" | "createdAt" | "updatedAt"> { }

export class SubscriptionModel
  extends Model<SubscriptionAttributes, SubscriptionCreationAttributes>
  implements SubscriptionAttributes {
  public id!: number;
  public userId!: number;
  public planId!: number;
  public stripeSubscriptionId?: string;
  public startDate!: string;
  public endDate!: string;
  public status!: "active" | "canceled" | "expired";
  public autoRenew!: boolean;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  public deletedAt?: Date | null;
  public stripeSessionId?: string;
}
