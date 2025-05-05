export interface ModuleRequest {
    name: boolean;
    description: string;
    projectId: string;
  }
  
  export interface ModuleResponse {
    createdAt: Date;
    deletedAt: Date;
    id: number;
    isActive: boolean;
    logo?: string | null;
    name: string;
    updatedAt: Date;
  }
  
  export interface UpdateModuleRequest {
    name?: boolean;
    description?: string;
    projectId?: string;
  }