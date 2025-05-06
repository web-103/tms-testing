import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface ITagsStatus extends BaseModelAttributes {
  isActive: boolean;
  slug: string;
  value: string;
}

export type TagsStatusAttributes = Optional<ITagsStatus, "id">;

export class TagsStatusModel
  extends Model<ITagsStatus, TagsStatusAttributes>
  implements TagsStatusAttributes
{
  createdAt: Date | null;
  deletedAt?: Date | null;
  id?: number | null;
  isActive: boolean | null;
  slug: string | null;
  updatedAt: Date | null;
  value: string | null;
}
