import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IUserPlan extends BaseModelAttributes {
  userId: number;
  planId: number;
  numberOfDays?: number;
  numberOfQa?: number;
  isActive?: boolean | null;
  subscriptionId?: number | null;
  planName?: string | null;
  planStatus?: string | null;
  planPrice?: string | null;
  planFeatures?: Record<string, any> | null;
  accessModules?: Record<string, any> | null;
}

export type UserPlanAttributes = Optional<IUserPlan, "id">;

export class UserPlanModel
  extends Model<IUserPlan, UserPlanAttributes>
  implements IUserPlan
{
  public id!: number;
  public userId: number;
  public planId: number;
  public numberOfDays: number;
  public numberOfQa: number;
  public isActive!: boolean | null;
  public deletedAt!: Date | null;
  public createdAt!: Date;
  public updatedAt!: Date;
}
