import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IProject extends BaseModelAttributes {
  name: string;
  description?: string | null;
  startDate: Date;
  endDate: Date;
  tags?: string[];
  createdBy: string;
  isArchive?: boolean;
  assignUser?: string[]
  organizationId: string;
}

// Allow omission of `id` on creation
export type ProjectAttributes = Optional<IProject, "id">;

export class ProjectModel
  extends Model<IProject, ProjectAttributes>
  implements IProject
{
  id!: number;
  name!: string;
  description!: string | null;
  startDate!: Date;
  endDate!: Date;
  tags?: string[];
  assignUser: string[]
  organizationId: string;
  createdBy!: string;
  isArchive!: boolean;
  deletedAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
