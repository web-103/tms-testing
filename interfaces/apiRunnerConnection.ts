import { Model } from "sequelize";

export interface ApiRunnerConnectionAttributes {
  id: number;
  userId: number;
  collectionId: number;
  projectId: number;
  githubRepo?: string;
  githubSourceBranch?: string;
  githubBranch?: string;
  azureProjectId?: string;
  azureRepoName?: string;
  githubTokenResponse?: Record<string, any>;
  connectionType: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class ApiRunnerConnectionModel
  extends Model<ApiRunnerConnectionAttributes>
  implements ApiRunnerConnectionAttributes
{
  public id!: number;
  public userId!: number;
  public collectionId!: number;
  public projectId!: number;
  public githubRepo?: string;
  public githubSourceBranch?: string;
  public githubBranch?: string;
  public githubTokenResponse?: Record<string, any>;
  public connectionType!: string;
  public createdAt!: Date;
  public updatedAt!: Date;
  public deletedAt?: Date | null;
}

export interface ApiRunnerConnectionRequest {
  userId: number;
  collectionId: number;
  projectId: number;
  githubRepo?: string;
  githubSourceBranch?: string;
  githubBranch?: string;
  githubTokenResponse?: Record<string, any>;
  connectionType: string;
}

export interface CreateApiRunnerConnectionResponse {
  status: number;
  success: boolean;
  message: string;
  data: ApiRunnerConnectionModel;
  options: Record<string, any>;
}

export interface ApiResponse<T> {
  status: number;
  success: boolean;
  message: string;
  data: T;
  options: Record<string, unknown>;
}

export interface ApiRunnerConnectionResponseModel {
  id: number;
  userId: number;
  collectionId: number;
  projectId: number;
  githubRepo?: string;
  githubSourceBranch?: string;
  githubBranch?: string;
  githubTokenResponse?: Record<string, any>;
  connectionType: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export type GetApiRunnerConnectionsResponse = ApiResponse<
  ApiRunnerConnectionResponseModel[]
>;

export interface UpdatedApiRunnerConnection {
  id: number;
  userId: number;
  collectionId: number;
  projectId: number;
  githubRepo?: string;
  githubSourceBranch?: string;
  githubBranch?: string;
  githubTokenResponse?: Record<string, any>;
  connectionType: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface UpdateApiRunnerConnectionResponse {
  status: number;
  success: boolean;
  message: string;
  data: UpdatedApiRunnerConnection;
  options: Record<string, unknown>;
}

export interface DeleteApiRunnerConnectionResponse {
  status: number;
  success: boolean;
  message: string;
  data: UpdatedApiRunnerConnection;
  options: Record<string, unknown>;
}
