import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPermission extends BaseModelAttributes {
  name: string;
  key: string;
  description?: string | null;
  isActive?: boolean;
  method?: string | null;
}

export type PermissionAttributes = Optional<IPermission, "id">;

export class PermissionModel
  extends Model<IPermission, PermissionAttributes>
  implements IPermission
{
  id!: number;
  name!: string;
  key!: string;
  description!: string | null;
  isActive!: boolean;
  method!: string | null;
  deletedAt!: Date | null;
  createdAt!: Date;
  updatedAt!: Date;
}
