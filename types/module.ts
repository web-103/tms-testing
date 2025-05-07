import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IModule extends BaseModelAttributes {
  name: string;
  description?: string | null;
  projectId: number;
  createdBy: number;
}

// Create the User model class
export type ModuleAttributes = Optional<IModule, "id">;

export class ModuleModel
  extends Model<IModule, ModuleAttributes>
  implements IModule
{
  id: number;
  name: string | null;
  description?: string | null;
  projectId: number | null;
  createdBy: number | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  deletedAt?: Date | null;
}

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
