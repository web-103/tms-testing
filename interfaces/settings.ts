import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

// Interface for settings attributes
export interface ISettings extends BaseModelAttributes {
  canEditClientInfo: boolean;
  userId?: number;
}

export type SettingsAttributes = Optional<ISettings, "id">;

export class SettingsModel
  extends Model<ISettings, SettingsAttributes>
  implements ISettings
{
  id!: number;
  canEditClientInfo!: boolean;
  createdAt!: Date | null;
  updatedAt!: Date | null;
  deletedAt?: Date | null;
  userId?: number;
}
