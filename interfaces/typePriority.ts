import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface ITagsPriority extends BaseModelAttributes {
  isActive: boolean;
  slug: string;
  value: string;
}

export type TagsPriorityAttributes = Optional<ITagsPriority, "id">;

export class TagsPriorityModel
  extends Model<ITagsPriority, TagsPriorityAttributes>
  implements TagsPriorityAttributes
{
  createdAt: Date | null;
  deletedAt?: Date | null;
  id?: number | null;
  isActive: boolean | null;
  slug: string | null;
  updatedAt: Date | null;
  value: string | null;
}
