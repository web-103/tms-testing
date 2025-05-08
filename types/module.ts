export interface ModuleRequest {
  name: boolean;
  description: string;
  projectId: number;
}

export interface ModuleResponse {
  createdAt: Date;
  deletedAt: Date;
  id: number;
  name: string;
  description: string | null;
  createdBy: number;
  projectId: number;
  updatedAt: Date;
}

export interface UpdateModuleRequest {
  name?: boolean;
  description?: string;
  projectId?: string;
}
