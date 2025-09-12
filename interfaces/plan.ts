import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPlan extends BaseModelAttributes {
  name: string;
  description?: string | null;
  isActive?: boolean | null;
  numberOfDays: number;
  numberOfQa: number;
  createdBy: number;
  organizationId: string;
  features?: JSON;
  accessModules?: JSON;
  price?: string;
  stripePriceId?: string;
  slug?: string;
  billingCycle?: string;
}

export type PlanAttributes = Optional<IPlan, "id">;

export class PlanModel extends Model<IPlan, PlanAttributes> implements IPlan {
  public id!: number;
  public name!: string;
  public description!: string | null;
  public isActive!: boolean | null;
  public numberOfDays!: number;
  public numberOfQa!: number;
  public createdBy!: number;
  public organizationId!: string;
  public features!: JSON;
  public price!: string;
  public deletedAt!: Date | null;
  public createdAt!: Date;
  public updatedAt!: Date;
  public stripePriceId!: string;
}

export interface CreatePlanResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}export interface UpdatePlanResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}

export interface DeletePlanResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    id: string;
  };
  options: Record<string, unknown>;
}

export interface PlanItem {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  features: string;
  numberOfQa: number;
  numberOfDays: string;
  organizationId: string;
  createdBy: string;
  price: string;
  createdAt: string; // ISO timestamp
}

export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}

export interface ListAllPlansData {
  rows: PlanItem[];
  pagination: PaginationMeta;
}

export interface ListAllPlansResponse {
  status: number;
  success: boolean;
  message: string;
  data: ListAllPlansData;
  options: Record<string, unknown>;
}

export interface PlanDetails {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  features: string;
  numberOfQa: number;
  numberOfDays: string;
  organizationId: string;
  price: string;
  createdAt: string; // ISO date string
}

export interface GetPlanByIdResponse {
  status: number;
  success: boolean;
  message: string;
  data: PlanDetails;
  options: Record<string, unknown>;
}

export interface PlanSummary {
  id: string;
  name: string;
}

export interface PlanListResponse {
  status: number;
  success: boolean;
  message: string;
  data: PlanSummary[];
  options: Record<string, unknown>;
}
