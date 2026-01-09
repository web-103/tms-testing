import { Model } from "sequelize";

export interface BaseModelAttributes {
  createdAt: Date;
  deletedAt?: Date | null;
  id: number;
  updatedAt: Date;
}

export interface BaseModel
  extends Model<BaseModelAttributes>,
    BaseModelAttributes {
  associate?(models: any): void;
}

export interface ErrorData {
  [key: string]: unknown;
}
