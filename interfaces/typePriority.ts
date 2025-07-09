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
  implements TagsPriorityAttributes {
  createdAt: Date | null;
  deletedAt?: Date | null;
  id?: number | null;
  isActive: boolean | null;
  slug: string | null;
  updatedAt: Date | null;
  value: string | null;
}


export interface TestPriority {
  id: string;
  isActive: boolean;
  slug: string;
  value: string;
  createdAt: string;
}

export interface Pagination {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}

export interface TestPriorityData {
  rows: TestPriority[];
  pagination: Pagination;
}

export interface TestPriorityResponse {
  status: number;
  success: boolean;
  message: string;
  data: TestPriorityData;
  options: Record<string, unknown>;
}
