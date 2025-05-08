import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IPermission extends BaseModelAttributes {
  displayName: string;
  moduleName: string;
  mainModule: string;
  subModuleName: string;
  routeName: string;
}

export type PermissionAttributes = Optional<IPermission, "id">;

export class PermissionModel
  extends Model<IPermission, PermissionAttributes>
  implements IPermission
{
  createdAt: Date | null;
  deletedAt?: Date | null;
  displayName: string | null;
  id: number | null;
  mainModule: string | null;
  moduleName: string | null;
  routeName: string | null;
  subModuleName: string | null;
  updatedAt: Date | null;
}
