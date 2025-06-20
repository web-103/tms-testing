import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPlan extends BaseModelAttributes {
  name: string;
  description?: string | null;
  isActive?: boolean | null;
  numberOfDays: number;
  numberOfQa: number;
  createdBy: number;
  organizationId: string;
  features?: JSON;
  price?: string;
}

export type PlanAttributes = Optional<IPlan, "id">;

export class PlanModel extends Model<IPlan, PlanAttributes> implements IPlan {
  public id!: number;
  public name!: string;
  public description!: string | null;
  public isActive!: boolean | null;
  public numberOfDays!: number;
  public numberOfQa!: number;
  public createdBy!: number;
  public organizationId!: string;
  public features!: JSON;
  public price!: string;
  public deletedAt!: Date | null;
  public createdAt!: Date;
  public updatedAt!: Date;
}
