import { Model } from "sequelize";

export class DefectPriorityModel extends Model {
  id!: number;
  name!: string;
  slug!: string;
  createdBy!: number;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
}
