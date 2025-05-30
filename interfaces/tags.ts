import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface ITags extends BaseModelAttributes {
  isActive: boolean;
  slug: string;
  value: string;
  createdBy: number;
  organizationId: string;

}

export type TagsAttributes = Optional<ITags, "id">;

export class TagsModel
  extends Model<ITags, TagsAttributes>
  implements TagsAttributes
{
  createdAt: Date | null;
  deletedAt?: Date | null;
  id?: number | null;
  isActive: boolean | null;
  slug: string | null;
  updatedAt: Date | null;
  value: string | null;
  createdBy: number | null;
  organizationId: string;
}
