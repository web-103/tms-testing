import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export interface IRolePermission extends BaseModelAttributes {
  roleId: number;
  isActive?: boolean;
  permissionIds?: number[];
}

export type RolePermissionAttributes = Optional<IRolePermission, "id">;

export class RolePermissionModel
  extends Model<IRolePermission, RolePermissionAttributes>
  implements IRolePermission {
  public id!: number;
  public roleId!: number;
  public isActive!: boolean;
  public createdAt!: Date;
  public updatedAt!: Date;
  public deletedAt!: Date | null;
  public permissionIds!: number[];
}

export interface AssignPermissionToRoleResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}
export interface UpdateRolePermissionStatusResponse {
  status: number;
  success: boolean;
  message: string;
  data: Record<string, unknown>;
  options: Record<string, unknown>;
}
