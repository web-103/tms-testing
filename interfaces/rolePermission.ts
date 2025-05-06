import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IRolePermission extends BaseModelAttributes {
  roleId: number;
  permissionId: number;
  isActive?: boolean;
}

export type RolePermissionAttributes = Optional<IRolePermission, "id">;

export class RolePermissionModel
  extends Model<IRolePermission, RolePermissionAttributes>
  implements IRolePermission
{
  public id!: number;
  public roleId!: number;
  public permissionId!: number;
  public isActive!: boolean;
  public createdAt!: Date;
  public updatedAt!: Date;
  public deletedAt!: Date | null;
}
