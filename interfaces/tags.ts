import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";
import { PaginationMeta } from "./project";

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
  implements TagsAttributes {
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


export interface ListTagsQuery {
  page?: number;
  size?: number;
  search?: string;
  sortby?: string;
  sortorder?: 'ASC' | 'DESC';
}

export interface TagItem {
  id: string;
  isActive: boolean;
  value: string;
  createdAt: string;
  organizationId: string;
  createdBy: string;
}



export interface ListTagsResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    rows: TagItem[];
    pagination: PaginationMeta;
  };
  options: Record<string, any>;
}

export interface CreateTagResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}

export interface DeleteTagResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
  };
  options: Record<string, unknown>;
}

export interface GetTagByIdResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
    isActive: boolean;
    slug: string | null;
    value: string;
    createdAt: string;
    organizationId: string;
    createdBy: string;
  };
  options: Record<string, any>;
}

