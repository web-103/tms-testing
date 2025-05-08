import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IModule extends BaseModelAttributes {
  name: string;
  description?: string | null;
  projectId: number;
  createdBy: number;
  module_identifier?: string;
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
  module_identifier?: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  deletedAt?: Date | null;
}
