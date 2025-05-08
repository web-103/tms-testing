import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPlan extends BaseModelAttributes {
  name: string;
  description?: string | null;
  isActive?: boolean | null;
  numberOfQa: number;
  numberOfProject: number;
  numberOfTestCases?: number;
  createdBy: number;
}

export type PlanAttributes = Optional<IPlan, "id">;

export class PlanModel extends Model<IPlan, PlanAttributes> implements IPlan {
  public id!: number;
  public name!: string;
  public description!: string | null;
  public isActive!: boolean | null;
  public numberOfQa!: number;
  public numberOfProject!: number;
  public numberOfTestCases!: number;
  public createdBy!: number;
  public deletedAt!: Date | null;
  public createdAt!: Date;
  public updatedAt!: Date;
}
