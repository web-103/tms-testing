import { Model, Optional, DataTypes, Sequelize } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IApiRunnerHistory extends BaseModelAttributes {
  projectId: number;
  createdBy: number;
  totalTestCase?: number;
  passTestCase?: number;
  failedTestCase?: number;
  skippedTestCase?: number;
  filePath?: string;
}

export type ApiRunnerHistoryAttributes = Optional<
  IApiRunnerHistory,
  "id"
>;

export class ApiRunnerHistoryModel
  extends Model<
    IApiRunnerHistory,
    ApiRunnerHistoryAttributes
  >
  implements IApiRunnerHistory
{
  id!: number;
  projectId!: number;
  createdBy!: number;
  totalTestCase!: number;
  passTestCase!: number;
  failedTestCase!: number;
  skippedTestCase!: number;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt?: Date;
  filePath?: string;
}

// API Response Interfaces
export interface GetAllApiRunnerHistoriesResponse {
  data: {
    count: number;
    rows: ApiRunnerHistoryWithRelations[];
  };
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface ApiRunnerHistoryWithRelations extends IApiRunnerHistory {
  createdUser?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  project?: {
    id: number;
    name: string;
    description?: string;
  };
}

export interface GetSingleApiRunnerHistoryResponse {
  data: ApiRunnerHistoryWithRelations;
}

export interface CreateApiRunnerHistoryRequest {
  projectId: number;
  totalTestCase: number;
  passTestCase: number;
  failedTestCase: number;
  skippedTestCase: number;
  filePath?: string;
  email?: string;
}

export interface DeleteApiRunnerHistoryResponse {
  message: string;
}
