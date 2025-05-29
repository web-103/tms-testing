import { Model, Optional } from "sequelize";
import { BaseModelAttributes } from "./common";

export type ActionTypes = "changeEmail" | "deleteUser";

export interface IAuditTrail extends BaseModelAttributes {
  actionType: ActionTypes;
  actionMadeBy: number;
  actionTakenFor: number;
  oldEmail?: string | null;
  newEmail?: string | null;
  actionReason?: string | null;
}

export type AuditTrailAttributes = Optional<IAuditTrail, "id">;

export class AuditTrailModel
  extends Model<IAuditTrail, AuditTrailAttributes>
  implements IAuditTrail
{
  id: number;
  actionType: ActionTypes;
  actionMadeBy: number;
  actionTakenFor: number;
  oldEmail?: string | null;
  newEmail?: string | null;
  actionReason?: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  deletedAt?: Date | null;
}
