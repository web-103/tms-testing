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
  assignUser?: string[];
  language?: string;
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

export interface JiraIntegrationDetails {
  status: boolean;
  jiraBaseUrl: string;
  jiraEmail: string;
  jiraApiToken: string;
}

export interface ProjectUser {
  uniqueIdentifier: string;
  fullName: string;
  companyName: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  tags: string | null;
  isArchive: boolean;
  createdBy: string;
  organizationId: string;
  createdAt: string;
  modulesCount: string;

  jiraIntegration?: JiraIntegrationDetails;
  user?: ProjectUser;
}

export interface PaginationMeta {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}

export interface ListProjectsSuccessResponse {
  status: number;
  success: boolean;
  message: string;
  data: {
    rows: ProjectItem[];
    pagination: PaginationMeta;
  };
  options: Record<string, unknown>;
}