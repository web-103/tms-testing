import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IUserPlan extends BaseModelAttributes {
  userId: number;
  planId: number;
  isActive?: boolean | null;
  planType?: PlanTypes | null;
  isPaid?: boolean | null;
}

export type UserPlanAttributes = Optional<IUserPlan, "id">;

export class UserPlanModel extends Model<IUserPlan, UserPlanAttributes> implements IUserPlan {
  public id!: number;
  public userId: number;
  public planId: number;
  public isActive!: boolean | null;
  public deletedAt!: Date | null;
  public createdAt!: Date;
  public updatedAt!: Date;
  public planType?: PlanTypes | null;
  public isPaid?: boolean | null;
}

export type PlanTypes = "free" | "trial" | "paid";