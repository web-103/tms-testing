export interface ModuleRequest {
  name: string;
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

// ListModuleResponse.ts

export interface ListModuleResponse {
  status: number;
  success: boolean;
  message: string;
  data: ListModuleData;
  options: Record<string, any>;
}

export interface ListModuleData {
  rows: Module[];
  pagination: PaginationInfo;
}

export interface Module {
  id: string;
  name: string;
  description: string;
  projectId: string;
  createdBy: string;
  moduleIdentifier: string;
  createdAt: string;
  project: {
    id: string;
    name: string;
  };
  user: {
    id: string;
    first_name: string;
    last_name: string;
    unique_identifier: string;
  };
}

export interface PaginationInfo {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  perPage: number;
}

export interface CreateModuleResponse {
  status: number;  
  success: boolean; 
  message: string;  
  data: Record<string, never>;
  options: Record<string, never>;
}

export interface ListModuleDropdownRequestQuery {
  projectId?: string;     
  moduleIdentifier?: string;
  search?: string;
}


export interface ModuleDropdownItem {
  id: string;
  name: string;
  moduleIdentifier: string;
  testCaseCount: string; // this comes as a string due to Sequelize literal count
}

export interface ListModuleDropdownResponse {
  status: number;          // 200
  success: boolean;        // true
  message: string;         // "Modules fetched successfully."
  data: ModuleDropdownItem[];
  options: Record<string, never>; // Empty object in current response
}

export interface UpdateModuleResponse {
  status: number;  
  success: boolean; 
  message: string;  
  data: Record<string, never>;
  options: Record<string, never>;
}

export interface DeleteModuleSuccessResponse {
  status: number;  
  success: boolean;  
  message: string; 
  data: {
    id: string;
  };
  options: Record<string, never>;
}

export interface ModuleTestCase {
  id: string;
  testCaseIdentifier: string;
  title: string;
  expectedOutcome: string;
  status: string;
  testCaseType: string;
}

export interface ModuleProject {
  id: string;
  name: string;
}

export interface GetModuleByIdResponse {
  status: number; // 200
  success: boolean; // true
  message: string; // "Module fetched successfully."
  data: {
    id: string;
    name: string;
    description: string | null;
    createdBy: string;
    testCaseCount: string; // or number, depending on your DB driver
    moduleIdentifier: string;
    projectId: ModuleProject;
    testCase: ModuleTestCase[];
  };
  options: Record<string, never>; // {}
}
