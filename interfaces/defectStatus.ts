import { Model } from "sequelize";

export class DefectStatusModel extends Model {
  id!: number;
  name!: string;
  slug!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
}
